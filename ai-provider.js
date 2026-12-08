/**
 * One function, three providers.
 *
 * Which one runs is decided by AI_PROVIDER. Gemini is the default because it
 * is the only one of the three with a genuine free tier. Moving to a paid
 * provider later is a one-line change in .env — no code, no redeploy of logic.
 */

const DEFAULT_MODEL = {
  gemini: "gemini-2.5-flash",
  anthropic: "claude-sonnet-4-20250514",
  openai: "gpt-4o-mini",
};

const KEY_VAR = {
  gemini: "GEMINI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
};

export function aiConfig() {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (!DEFAULT_MODEL[provider]) {
    return { provider, ok: false, reason: `Unknown AI_PROVIDER "${provider}".` };
  }
  const key = process.env[KEY_VAR[provider]];
  return {
    provider,
    model: process.env.AI_MODEL || DEFAULT_MODEL[provider],
    keyVar: KEY_VAR[provider],
    ok: !!key,
    reason: key ? null : `${KEY_VAR[provider]} is not set.`,
  };
}

/** Raised with a message already safe to show a student. */
class AiError extends Error {
  constructor(message, status = 502) { super(message); this.status = status; }
}

/**
 * @param {string} system  instructions for the model
 * @param {{role:'user'|'assistant', content:string}[]} messages
 * @returns {Promise<string>} the reply text
 */
export async function askModel(system, messages) {
  const cfg = aiConfig();
  if (!cfg.ok) throw new AiError("The assistant is not configured yet.", 503);

  const call =
    cfg.provider === "gemini" ? callGemini :
    cfg.provider === "anthropic" ? callAnthropic :
    callOpenAI;

  return call(cfg, system, messages);
}

/* ─────────────── Gemini (free tier) ─────────────── */
async function callGemini(cfg, system, messages) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: { maxOutputTokens: 1400, temperature: 0.4 },
    }),
  }).catch(() => { throw new AiError("Could not reach the assistant."); });

  if (!res.ok) {
    const body = await res.text();
    console.error("gemini error", res.status, body.slice(0, 500));
    if (res.status === 404) {
      throw new AiError(
        `The model "${cfg.model}" is not available to this key. Run "npm run ai:models" to list the ones that are, then set AI_MODEL.`,
        503
      );
    }
    if (res.status === 429) throw new AiError("The free daily limit is used up. Try again tomorrow, or upgrade the plan.", 429);
    if (res.status === 400 || res.status === 403) throw new AiError("The assistant is not configured correctly.", 503);
    throw new AiError("The assistant could not answer just now.");
  }

  const data = await res.json();
  const blocked = data?.promptFeedback?.blockReason;
  if (blocked) throw new AiError("That question was blocked by the safety filter. Try rephrasing it.", 400);

  return (data?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text).filter(Boolean).join("\n").trim();
}

/* ─────────────── Anthropic ─────────────── */
async function callAnthropic(cfg, system, messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model: cfg.model, max_tokens: 1400, system, messages }),
  }).catch(() => { throw new AiError("Could not reach the assistant."); });

  if (!res.ok) {
    const body = await res.text();
    console.error("anthropic error", res.status, body.slice(0, 500));
    if (res.status === 429) throw new AiError("The assistant is busy. Try again in a moment.", 429);
    if (res.status === 401) throw new AiError("The assistant is not configured correctly.", 503);
    throw new AiError("The assistant could not answer just now.");
  }

  const data = await res.json();
  return (data?.content || []).map((b) => b.text).filter(Boolean).join("\n").trim();
}

/* ─────────────── OpenAI ─────────────── */
async function callOpenAI(cfg, system, messages) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 1400,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  }).catch(() => { throw new AiError("Could not reach the assistant."); });

  if (!res.ok) {
    const body = await res.text();
    console.error("openai error", res.status, body.slice(0, 500));
    if (res.status === 429) throw new AiError("The assistant is busy, or the credit has run out.", 429);
    if (res.status === 401) throw new AiError("The assistant is not configured correctly.", 503);
    throw new AiError("The assistant could not answer just now.");
  }

  const data = await res.json();
  return (data?.choices?.[0]?.message?.content || "").trim();
}

export { AiError };
