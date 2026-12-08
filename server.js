import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Razorpay from "razorpay";
import crypto from "crypto";
import admin from "firebase-admin";
import { askModel, aiConfig, AiError } from "./ai-provider.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const IS_PROD = process.env.NODE_ENV === "production" || !!process.env.VERCEL;

/* ───────────────────────── firebase admin ─────────────────────────
   The server is the only thing allowed to decide who is on a paid plan.
   Without credentials it fails closed: every protected route returns 503
   rather than quietly trusting the browser.                            */
let adminReady = false;
try {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw && !admin.apps.length) {
    const creds = JSON.parse(raw);
    if (creds.private_key) creds.private_key = creds.private_key.replace(/\\n/g, "\n");
    admin.initializeApp({ credential: admin.credential.cert(creds) });
  }
  adminReady = !!admin.apps.length;
} catch (e) {
  console.error("firebase-admin failed to initialise:", e.message);
}
if (!adminReady) {
  console.warn("[saint] FIREBASE_SERVICE_ACCOUNT is not set — /api/chat and payment routes are disabled.");
}
const adminDb = () => admin.firestore();

/* ───────────────────────── auth ───────────────────────── */

// Verifies the Firebase ID token in the Authorization header and loads the
// caller's own user document. Nothing about identity or plan comes from the body.
async function authenticate(req, res, next) {
  if (!adminReady) {
    return res.status(503).json({ error: "Server auth is not configured." });
  }
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Sign in required." });

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    const snap = await adminDb().collection("users").doc(decoded.uid).get();
    if (!snap.exists) return res.status(403).json({ error: "No profile for this account." });
    req.uid = decoded.uid;
    req.user = snap.data();
    next();
  } catch (e) {
    console.error("token verification failed:", e.message);
    return res.status(401).json({ error: "Session expired. Sign in again." });
  }
}

const requirePaid = (req, res, next) =>
  req.user?.plan === "paid"
    ? next()
    : res.status(402).json({ error: "This is a premium feature. Upgrade to use it." });

const requireTeacher = (req, res, next) =>
  req.user?.role === "teacher"
    ? next()
    : res.status(403).json({ error: "Teachers only." });

/* A small per-user throttle so one account cannot run up the API bill.
   In-memory, so it resets when a serverless instance recycles — a floor,
   not a guarantee. Move it to Firestore if abuse ever becomes real.     */
const hits = new Map();
function throttle(limit, windowMs) {
  return (req, res, next) => {
    const now = Date.now();
    const log = (hits.get(req.uid) || []).filter((t) => now - t < windowMs);
    if (log.length >= limit) {
      return res.status(429).json({ error: "Too many messages. Wait a minute and try again." });
    }
    log.push(now);
    hits.set(req.uid, log);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

/* ───────────────────────── AI assistant ─────────────────────────
   The key lives here and never leaves. The browser only ever sees the reply. */

const SYSTEM_PROMPT = (name, cls) => `You are the study assistant for Saint Academy, a coaching centre in Bengaluru for CBSE classes 6 to 10, following the NCERT syllabus.

You are helping ${name || "a student"}${cls ? `, who is in Class ${cls}` : ""}.

How to help:
- Work problems through step by step. Never give a bare answer — the point is that they learn the method.
- Maths: show every line of working, and name the rule or formula at each step.
- Science: use concrete, everyday examples, and keep to the NCERT definitions they will be marked against.
- Hindi: you may answer in Hindi or in both languages, whichever helps.
- Social Science: give the reasoning and the dates, not just the conclusion.
- Pitch it at Class ${cls || "6-10"} level. If a question is far above their class, answer it, but say so.
- If they have simply given you a homework question to do for them, walk them through it instead.
- Be warm and brief. No flattery.`;

app.post("/api/chat", authenticate, requirePaid, throttle(25, 60_000), async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || !messages.length) {
    return res.status(400).json({ error: "No message sent." });
  }

  // Only the last 20 turns, text only, roles normalised — the client cannot
  // smuggle a system prompt or an oversized payload through.
  const clean = messages
    .slice(-20)
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content.slice(0, 6000),
    }));
  if (!clean.length) return res.status(400).json({ error: "No message sent." });

  try {
    const reply = await askModel(SYSTEM_PROMPT(req.user?.name, req.user?.cls), clean);
    return res.json({ reply: reply || "I could not produce an answer. Try rephrasing?" });
  } catch (e) {
    if (e instanceof AiError) return res.status(e.status).json({ error: e.message });
    console.error("chat failed:", e.message);
    return res.status(502).json({ error: "The assistant could not answer just now." });
  }
});

/* ───────────────────────── payments ─────────────────────────
   A plan is only ever written here, after a signature check.      */

const WEEKLY_PAISE = 20000; // ₹200

// The sandbox order path is opt-in and can never switch itself on in production.
const MOCK_ALLOWED = !IS_PROD && process.env.ALLOW_MOCK_PAYMENTS === "true";

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

app.post("/api/create-order", authenticate, throttle(10, 60_000), async (req, res) => {
  // The amount is ours, not the client's.
  const options = {
    amount: WEEKLY_PAISE,
    currency: "INR",
    receipt: `sa_${req.uid.slice(0, 12)}_${Date.now()}`,
    notes: { uid: req.uid },
  };

  if (!razorpay) {
    if (!MOCK_ALLOWED) {
      return res.status(503).json({ error: "Payments are not configured. Please contact the academy." });
    }
    return res.json({ ...mockOrder(options), isMock: true });
  }

  try {
    const order = await razorpay.orders.create(options);
    return res.json(order);
  } catch (err) {
    console.error("razorpay order failed:", err?.message || err);
    if (MOCK_ALLOWED) {
      console.warn("[saint] falling back to a sandbox order (local development only).");
      return res.json({ ...mockOrder(options), isMock: true });
    }
    // In production a Razorpay outage must look like an outage, never like a free pass.
    return res.status(502).json({ error: "Could not start the payment. Please try again." });
  }
});

function mockOrder(options) {
  return {
    id: `order_mock_${crypto.randomBytes(5).toString("hex")}`,
    entity: "order",
    amount: options.amount,
    amount_paid: 0,
    amount_due: options.amount,
    currency: options.currency,
    receipt: options.receipt,
    status: "created",
    attempts: 0,
    created_at: Math.floor(Date.now() / 1000),
    isMock: true,
  };
}

app.post("/api/verify-payment", authenticate, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id) {
    return res.status(400).json({ error: "Missing payment details." });
  }

  const isMock = razorpay_order_id.startsWith("order_mock_");
  if (isMock && !MOCK_ALLOWED) {
    // Someone has handed us a sandbox id on a real deployment.
    console.warn("[saint] rejected a mock order id from uid", req.uid);
    return res.status(400).json({ error: "Invalid payment." });
  }

  if (!isMock) {
    if (!razorpay_signature) return res.status(400).json({ error: "Missing signature." });
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    const a = Buffer.from(razorpay_signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      console.warn("[saint] bad payment signature from uid", req.uid);
      return res.status(400).json({ error: "Payment could not be verified." });
    }
  }

  try {
    const until = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await adminDb().collection("users").doc(req.uid).set(
      { plan: "paid", planUpdatedAt: new Date().toISOString(), paidUntil: until.toISOString() },
      { merge: true }
    );
    await adminDb().collection("paymentRequests").add({
      uid: req.uid,
      studentId: req.uid,
      studentName: req.user?.name || "Student",
      amount: WEEKLY_PAISE / 100,
      status: "approved",
      txnId: razorpay_payment_id,
      orderId: razorpay_order_id,
      sandbox: isMock,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return res.json({ success: true });
  } catch (e) {
    console.error("could not record payment:", e.message);
    return res.status(500).json({ error: "Payment taken but not recorded. Contact the academy." });
  }
});

// A teacher approving or rejecting a request — also the only other way a plan moves.
app.post("/api/payment-decision", authenticate, requireTeacher, async (req, res) => {
  const { requestId, decision } = req.body || {};
  if (!requestId || !["approved", "rejected"].includes(decision)) {
    return res.status(400).json({ error: "Bad request." });
  }
  try {
    const ref = adminDb().collection("paymentRequests").doc(requestId);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: "No such request." });

    const data = snap.data() || {};
    await ref.update({
      status: decision,
      decidedBy: req.uid,
      updatedAt: new Date().toISOString(),
    });

    const target = data.uid || data.studentId;
    if (target) {
      await adminDb().collection("users").doc(target).set(
        {
          plan: decision === "approved" ? "paid" : "free",
          planUpdatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }
    return res.json({ success: true });
  } catch (e) {
    console.error("decision failed:", e.message);
    return res.status(500).json({ error: "Could not update the request." });
  }
});

app.get("/api/health", (_req, res) => {
  const ai = aiConfig();
  res.json({
    ok: true,
    auth: adminReady,
    payments: !!razorpay,
    assistant: ai.ok,
    aiProvider: ai.provider,
    aiModel: ai.model,
    aiReason: ai.reason || undefined,
    mockPayments: MOCK_ALLOWED,
  });
});

if (!IS_PROD) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`[saint] api on http://localhost:${PORT}`));
}

export default app;
