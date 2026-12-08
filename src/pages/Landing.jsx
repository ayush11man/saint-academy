import { useEffect, useState } from "react";
import { getWeeklySchedule, SUBJECT_META } from "../schedule";
import PaymentPortal from "./PaymentPortal";
import ParticleMorph from "../components/ParticleMorph";
import GlassShatter from "../components/GlassShatter";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const SLOTS = ["4:00 – 5:00", "5:00 – 6:00", "6:00 – 7:00", "7:00 – 8:00"];

const TEACHERS = [
  { name: "Ayush",   subject: "maths"   },
  { name: "Dhun",    subject: "science" },
  { name: "Meena",   subject: "social"  },
  { name: "Pragati", subject: "hindi"   },
];

const FEATURES = [
  ["Material, by class and chapter",
   "Maths, Science, Social and Hindi — organised the way the NCERT book is organised, so it lines up with what was taught in school that week."],
  ["Homework help that explains",
   "Premium students photograph a problem and get it worked through step by step. It shows the reasoning, not just the answer."],
  ["Live classes on Google Meet",
   "Each subject has one teacher who takes it all year. The Join button on your dashboard turns on at the minute your class starts."],
  ["Doubts go straight to your teacher",
   "Not a ticket queue. It lands with the person who teaches you that subject, and they reply themselves."],
  ["Four to eight, Monday to Friday",
   "After school, before dinner. Saturdays are revision and weekly tests; Sundays are mock tests and homework checking."],
  ["Your teacher controls the content",
   "Notes and homework go up chapter by chapter as the class moves. Free accounts keep the NCERT textbooks and solutions."],
];

export default function Landing({ setPage, user, profile }) {
  const [visible, setVisible] = useState(false);
  const [ttClass, setTtClass] = useState("9");
  const [showPayment, setShowPayment] = useState(false);
  const isPaid = profile?.plan === "paid";

  useEffect(() => {
    const onMove = (e) => {
      document.querySelectorAll(".spotlight-card").forEach((card) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mouse-x", `${e.clientX - r.left}px`);
        card.style.setProperty("--mouse-y", `${e.clientY - r.top}px`);
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add("visible")),
      { threshold: 0.06, rootMargin: "0px 0px -40px 0px" }
    );
    const els = document.querySelectorAll(".scroll-reveal");
    els.forEach((el) => obs.observe(el));
    return () => els.forEach((el) => obs.unobserve(el));
  }, []);

  useEffect(() => { const t = setTimeout(() => setVisible(true), 80); return () => clearTimeout(t); }, []);

  const weekSched = getWeeklySchedule(ttClass);

  const roll = (text, delay = 0) =>
    text.split(" ").map((w, i) => (
      <span key={i} className="reveal-word-wrap" style={{ marginRight: "0.24em" }}>
        <span className="reveal-word" style={{ animationDelay: `${delay + i * 0.07}s` }}>{w}</span>
      </span>
    ));

  return (
    <div style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}>
      <style>{`
        .shell { max-width:1180px; margin:0 auto; padding:0 40px; }
        @media (max-width:760px){ .shell{ padding:0 22px; } }

        .hero-grid { display:grid; grid-template-columns:1.05fr 0.95fr; gap:60px; align-items:center; }
        @media (max-width:940px){ .hero-grid{ grid-template-columns:1fr; gap:36px; } }

        .feat-row {
          display:grid; grid-template-columns:52px 1fr 1.25fr; gap:28px;
          padding:30px 0; border-top:1px solid var(--rule); align-items:start;
        }
        .feat-row:last-child { border-bottom:1px solid var(--rule); }
        .feat-row:hover .feat-no { color:var(--a900); }
        .feat-no { font-family:var(--font-mono); font-size:12px; color:var(--text3); padding-top:5px; transition:color .35s var(--ease); }
        .feat-t  { font-family:var(--font-head); font-size:21px; line-height:1.25; letter-spacing:-0.015em; }
        .feat-d  { font-size:14.5px; line-height:1.75; color:var(--text2); }
        @media (max-width:860px){
          .feat-row{ grid-template-columns:40px 1fr; gap:16px; }
          .feat-d{ grid-column:2; }
        }

        .cls-tab {
          background:none; border:0; border-bottom:2px solid transparent; cursor:pointer;
          font-family:var(--font-mono); font-size:12.5px; font-weight:700; letter-spacing:0.08em;
          color:var(--text3); padding:7px 2px; margin-right:26px; transition:all .3s var(--ease);
        }
        .cls-tab:hover  { color:var(--text2); }
        .cls-tab.on     { color:var(--text); border-bottom-color:var(--a900); }

        .tt th { padding:12px 10px; font-family:var(--font-mono); font-size:10px; letter-spacing:0.16em;
                 text-transform:uppercase; color:var(--text3); font-weight:700; border-bottom:1px solid var(--rule); }
        .tt td { padding:13px 8px; border-bottom:1px solid var(--rule); text-align:center; }
        .tt tr:hover td { background:rgba(255,255,255,0.015); }

        .plan { border:1px solid var(--border); border-radius:3px; padding:34px 30px; text-align:left; }
        .plan--pick { border-color:var(--a-dim2); background:rgba(224,122,63,0.035); }
        @media (max-width:760px){ .plans{ grid-template-columns:1fr !important; } }
      `}</style>

      {/* ───────────────────────── HERO ───────────────────────── */}
      <GlassShatter impact={{ x: 64, y: 30 }}>
        <section style={{ minHeight: "100vh", display: "flex", alignItems: "center", padding: "140px 0 90px", position: "relative", overflow: "hidden" }}>
          <div className="shell" style={{ width: "100%", opacity: visible ? 1 : 0, transition: "opacity 1s var(--ease)" }}>
            <div className="hero-grid">

              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 34 }}>
                  <span style={{ width: 34, height: 1, background: "var(--a900)" }} />
                  <span className="label">Bengaluru · Classes 6–10 · NCERT</span>
                </div>

                <h1 style={{ fontSize: "clamp(42px,6.2vw,80px)", fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.035em", marginBottom: 30 }}>
                  {roll("Small classes,", 0.1)}<br />
                  <span style={{ fontStyle: "italic", color: "var(--a900)" }}>{roll("taught properly.", 0.34)}</span>
                </h1>

                <p style={{ fontSize: 16.5, color: "var(--text2)", lineHeight: 1.78, maxWidth: 480, marginBottom: 14 }}>
                  Four subjects, four teachers, every weekday evening from four to eight.
                  Live on Meet, with notes and homework that follow your school's chapter order.
                </p>
                <p style={{ fontSize: 14, color: "var(--text3)", lineHeight: 1.7, maxWidth: 460, marginBottom: 38 }}>
                  ₹200 a week for the full thing. The NCERT textbooks and solutions stay free, always.
                </p>

                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 46 }}>
                  {user ? (
                    <button className="grad-btn magnetic-btn" style={{ padding: "14px 30px" }}
                      onClick={() => setPage(profile?.role === "teacher" ? "teacher" : "dashboard")}>
                      Go to dashboard
                    </button>
                  ) : (
                    <>
                      <button className="grad-btn magnetic-btn" style={{ padding: "14px 30px" }} onClick={() => setPage("signup")}>
                        Start free
                      </button>
                      <button className="btn-ghost magnetic-btn" style={{ padding: "14px 30px" }} onClick={() => setPage("login")}>
                        Sign in
                      </button>
                    </>
                  )}
                </div>

                <div style={{ display: "flex", gap: 38, flexWrap: "wrap", borderTop: "1px solid var(--rule)", paddingTop: 22 }}>
                  {[["5", "classes"], ["4", "subjects"], ["20", "hrs / week"], ["₹200", "per week"]].map(([n, l]) => (
                    <div key={l}>
                      <div style={{ fontFamily: "var(--font-head)", fontSize: 26, letterSpacing: "-0.03em", lineHeight: 1 }}>{n}</div>
                      <div className="label" style={{ marginTop: 7, fontSize: 9.5 }}>{l}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* particle morph — the four subjects, re-forming from one field of dots */}
              <div>
                <div style={{ border: "1px solid var(--border)", borderRadius: 3, background: "rgba(255,255,255,0.012)", padding: "14px 14px 10px" }}>
                  <ParticleMorph words={["MATHS", "SCIENCE", "SOCIAL", "HINDI"]} height={280} />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--rule)", paddingTop: 11, marginTop: 4 }}>
                    <span className="label" style={{ fontSize: 9.5 }}>What we teach</span>
                    <span className="label" style={{ fontSize: 9.5, color: "var(--text3)" }}>Move your cursor through it</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>
      </GlassShatter>

      {/* ───────────────────────── TEACHERS ───────────────────────── */}
      <section className="scroll-reveal shell" style={{ padding: "20px 40px 90px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 1, background: "var(--rule)", border: "1px solid var(--rule)" }}>
          {TEACHERS.map((t) => {
            const m = SUBJECT_META[t.subject];
            return (
              <div key={t.name} className="spotlight-card" style={{ border: 0, borderRadius: 0, padding: "26px 24px", background: "var(--bg)" }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: m.color, marginBottom: 16 }} />
                <div style={{ fontFamily: "var(--font-head)", fontSize: 20, letterSpacing: "-0.02em" }}>{t.name}</div>
                <div className="label" style={{ marginTop: 8, color: m.color, fontSize: 9.5 }}>{m.label}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ───────────────────────── FEATURES ───────────────────────── */}
      <section id="features" className="scroll-reveal shell" style={{ padding: "60px 40px 110px" }}>
        <div style={{ maxWidth: 620, marginBottom: 56 }}>
          <span className="label">What you get</span>
          <h2 style={{ fontSize: "clamp(30px,4.2vw,46px)", marginTop: 20, letterSpacing: "-0.03em" }}>
            Built around one idea — that a student should understand the chapter,
            <span style={{ fontStyle: "italic", color: "var(--a900)" }}> not memorise it</span>.
          </h2>
        </div>

        <div>
          {FEATURES.map(([title, desc], i) => (
            <div className="feat-row" key={title}>
              <div className="feat-no">{String(i + 1).padStart(2, "0")}</div>
              <h3 className="feat-t">{title}</h3>
              <p className="feat-d">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────────────────── TIMETABLE ───────────────────────── */}
      <section id="schedule" className="scroll-reveal shell" style={{ padding: "0 40px 110px" }}>
        <div style={{ maxWidth: 620, marginBottom: 34 }}>
          <span className="label">The week</span>
          <h2 style={{ fontSize: "clamp(26px,3.4vw,38px)", marginTop: 20, letterSpacing: "-0.03em" }}>
            Monday to Friday, four until eight.
          </h2>
          <p style={{ color: "var(--text2)", fontSize: 14.5, marginTop: 14, lineHeight: 1.7 }}>
            Saturday is revision, doubt-solving and the weekly test. Sunday is mock tests and homework checking.
          </p>
        </div>

        <div style={{ borderBottom: "1px solid var(--rule)", marginBottom: 6 }}>
          {["6", "7", "8", "9", "10"].map((c) => (
            <button key={c} className={`cls-tab${ttClass === c ? " on" : ""}`} onClick={() => setTtClass(c)}>
              CLASS {c}
            </button>
          ))}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="tt" style={{ width: "100%", borderCollapse: "collapse", minWidth: 660 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", width: 120 }}>Time</th>
                {DAY_LABELS.map((d) => <th key={d}>{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((timeLabel, slotIdx) => (
                <tr key={slotIdx}>
                  <td style={{ textAlign: "left", fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--text3)", whiteSpace: "nowrap" }}>{timeLabel}</td>
                  {weekSched.map((dayData, dayIdx) => {
                    const s = dayData.slots[slotIdx];
                    if (!s?.session) return <td key={dayIdx}><span style={{ fontSize: 11, color: "#4A443B", fontFamily: "var(--font-mono)" }}>—</span></td>;
                    const meta = SUBJECT_META[s.session.subject];
                    const who = s.session.teacher.charAt(0).toUpperCase() + s.session.teacher.slice(1);
                    return (
                      <td key={dayIdx}>
                        <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                          <span style={{ fontSize: 13.5, fontWeight: 600, color: meta.color, fontFamily: "var(--font-body)" }}>{meta.label}</span>
                          <span style={{ fontSize: 10.5, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>{who}</span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ───────────────────────── PRICING ───────────────────────── */}
      <section id="pricing" className="scroll-reveal shell" style={{ padding: "0 40px 110px" }}>
        <div style={{ maxWidth: 620, marginBottom: 44 }}>
          <span className="label">Fees</span>
          <h2 style={{ fontSize: "clamp(26px,3.4vw,38px)", marginTop: 20, letterSpacing: "-0.03em" }}>
            {profile?.role === "teacher" ? "Platform access" : "Two hundred rupees a week."}
          </h2>
        </div>

        {profile?.role === "teacher" ? (
          <div className="plan" style={{ maxWidth: 560 }}>
            <h3 style={{ fontSize: 22, marginBottom: 10 }}>Welcome, teacher</h3>
            <p style={{ color: "var(--text2)", fontSize: 14.5, lineHeight: 1.7, margin: 0 }}>
              You have full access to your classes, materials and student management.
            </p>
          </div>
        ) : isPaid ? (
          <div className="plan plan--pick" style={{ maxWidth: 680 }}>
            <span className="label"><b>Premium — active</b></span>
            <h3 style={{ fontSize: 24, margin: "16px 0 22px" }}>Everything is unlocked.</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 26px" }}>
              {["Full chapter-wise material", "Teacher's premium notes", "Homework, chapter by chapter",
                "Homework help from a photo", "Doubts to your subject teacher", "Live Meet classes",
                "Your class timetable", "Weekly and mock tests"].map((f) => (
                <div key={f} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13.5, color: "var(--text2)" }}>
                  <span style={{ color: "var(--a900)", fontSize: 11 }}>✓</span>{f}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="plans" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, maxWidth: 860 }}>
            <div className="plan">
              <span className="label">Free</span>
              <div style={{ margin: "18px 0 6px", display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontFamily: "var(--font-head)", fontSize: 40, letterSpacing: "-0.04em" }}>₹0</span>
                <span style={{ fontSize: 13, color: "var(--text3)" }}>forever</span>
              </div>
              <p style={{ color: "var(--text2)", fontSize: 14, lineHeight: 1.7, margin: "0 0 24px" }}>
                The official NCERT resources, and a clear view of when classes run.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 28 }}>
                {["NCERT textbooks, all subjects", "NCERT solutions, chapter-wise", "The live class timetable", "See when a class is running"].map((f) => (
                  <div key={f} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13.5, color: "var(--text2)" }}>
                    <span style={{ color: "var(--a900)", fontSize: 11 }}>✓</span>{f}
                  </div>
                ))}
                {["Teacher's notes", "Homework", "Homework help", "Live classes", "Doubts to teacher"].map((f) => (
                  <div key={f} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13.5, color: "#5C564C" }}>
                    <span style={{ fontSize: 11 }}>—</span>{f}
                  </div>
                ))}
              </div>
              <button className="btn-ghost magnetic-btn" style={{ width: "100%", padding: 13 }} onClick={() => setPage("signup")}>
                Start free
              </button>
            </div>

            <div className="plan plan--pick">
              <span className="label"><b>Premium</b></span>
              <div style={{ margin: "18px 0 6px", display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontFamily: "var(--font-head)", fontSize: 40, letterSpacing: "-0.04em", color: "var(--a900)" }}>₹200</span>
                <span style={{ fontSize: 13, color: "var(--text3)" }}>per week</span>
              </div>
              <p style={{ color: "var(--text2)", fontSize: 14, lineHeight: 1.7, margin: "0 0 24px" }}>
                Everything in Free, plus the classes themselves and the people who teach them.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 28 }}>
                {["Everything in Free", "Teacher's chapter-wise notes", "Homework and assignments",
                  "Homework help from a photo", "Live Meet classes", "Doubts to your subject teacher",
                  "Personal remarks from teachers", "Weekly and mock tests"].map((f) => (
                  <div key={f} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13.5, color: "var(--text)" }}>
                    <span style={{ color: "var(--a900)", fontSize: 11 }}>✓</span>{f}
                  </div>
                ))}
              </div>
              <button className="grad-btn magnetic-btn" style={{ width: "100%", padding: 13 }}
                onClick={() => (user ? setShowPayment(true) : setPage("signup"))}>
                {user ? "Upgrade for ₹200" : "Get started"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ───────────────────────── CONTACT ───────────────────────── */}
      <section id="contact" className="scroll-reveal shell" style={{ padding: "0 40px 100px" }}>
        <hr className="rule" style={{ marginBottom: 46 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, alignItems: "end", maxWidth: 900 }}>
          <div>
            <span className="label">Before you join</span>
            <h2 style={{ fontSize: "clamp(24px,3vw,34px)", marginTop: 18, letterSpacing: "-0.03em" }}>
              Ask us anything first.
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
            <a className="ulink" href="mailto:saintacademy@email.com" style={{ fontSize: 16 }}>saintacademy@email.com</a>
            <a className="ulink" href="tel:+918318081890" style={{ fontSize: 16, fontFamily: "var(--font-mono)" }}>+91 83180 81890</a>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid var(--rule)" }}>
        <div className="shell" style={{ padding: "26px 40px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <span className="label" style={{ fontSize: 9.5 }}>Saint Academy · Bengaluru</span>
          <span className="label" style={{ fontSize: 9.5 }}>Classes 6–10 · NCERT</span>
        </div>
      </footer>

      {showPayment && (
        <PaymentPortal profile={profile} onClose={() => setShowPayment(false)} onSuccess={() => setShowPayment(false)} />
      )}
    </div>
  );
}
