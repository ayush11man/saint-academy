import { useEffect, useRef } from "react";

/**
 * ParticleMorph
 * One field of particles that re-forms itself into each word in turn.
 * Nothing is created or destroyed between words — the same dots travel,
 * which is what makes it read as a morph rather than a crossfade.
 *
 * Each particle runs a damped spring toward its target pixel, and is
 * pushed away by the pointer. The spring is the whole trick: linear
 * tweening looks scripted, a spring looks physical.
 */
export default function ParticleMorph({
  words = ["MATHS", "SCIENCE", "SOCIAL", "HINDI"],
  height = 300,
  hold = 2600,
  color = "#E07A3F",
  dim = "#B4AB9C",
}) {
  const canvasRef = useRef(null);
  const raf = useRef(0);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = 1;
    let particles = [];
    let targetSets = [];
    let wordIndex = 0;
    let timer = null;
    const pointer = { x: -9999, y: -9999 };

    // Sample a word into a list of [x,y] points using an offscreen canvas.
    const sampleWord = (text, gap) => {
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const o = off.getContext("2d");
      if (!o) return [];
      o.fillStyle = "#000";
      o.textAlign = "center";
      o.textBaseline = "middle";
      const size = Math.min(W / (text.length * 0.62), H * 0.52);
      o.font = `700 ${size}px 'Fraunces', Georgia, serif`;
      o.fillText(text, W / 2, H / 2);
      const data = o.getImageData(0, 0, W, H).data;
      const pts = [];
      for (let y = 0; y < H; y += gap) {
        for (let x = 0; x < W; x += gap) {
          if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
        }
      }
      return pts;
    };

    const build = () => {
      const rect = cv.getBoundingClientRect();
      if (!rect.width) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.round(rect.width);
      H = Math.round(rect.height);
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const gap = W < 560 ? 5 : 4;
      targetSets = words.map((w) => sampleWord(w, gap));
      const most = Math.max(1, ...targetSets.map((s) => s.length));

      particles = new Array(most).fill(0).map(() => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: 0, vy: 0,
        tx: W / 2, ty: H / 2,
        size: Math.random() * 0.9 + 1.5,
        warm: Math.random() > 0.72,
        idle: false,
      }));
      assign(wordIndex);
    };

    // Point every particle at a slot in the new word. Spare particles
    // (words differ in length) drift to the edges and fade instead of popping.
    const assign = (i) => {
      const pts = targetSets[i] || [];
      if (!pts.length) return;
      for (let p = 0; p < particles.length; p++) {
        const q = particles[p];
        if (p < pts.length) {
          q.tx = pts[p][0];
          q.ty = pts[p][1];
          q.idle = false;
        } else {
          const t = (p - pts.length) / Math.max(1, particles.length - pts.length);
          q.tx = t < 0.5 ? -40 : W + 40;
          q.ty = H * ((p * 37) % 100) / 100;
          q.idle = true;
        }
      }
    };

    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 13225) {                       // 115px radius
          const d = Math.sqrt(d2) || 1;
          const f = ((115 - d) / 115) * 5;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
        p.vx += (p.tx - p.x) * 0.045;           // spring home
        p.vy += (p.ty - p.y) * 0.045;
        p.vx *= 0.88;                           // damping
        p.vy *= 0.88;
        p.x += p.vx;
        p.y += p.vy;

        if (p.idle) continue;
        ctx.fillStyle = p.warm ? color : dim;
        ctx.globalAlpha = p.warm ? 0.95 : 0.4;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      raf.current = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      const r = cv.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => { pointer.x = -9999; pointer.y = -9999; };

    // Wait for the display face so the sampled shapes are the real letterforms.
    const start = () => {
      build();
      if (!reduced) {
        raf.current = requestAnimationFrame(tick);
        timer = setInterval(() => {
          wordIndex = (wordIndex + 1) % words.length;
          assign(wordIndex);
        }, hold);
      } else {
        for (const p of particles) { p.x = p.tx; p.y = p.ty; }
        ctx.clearRect(0, 0, W, H);
        for (const p of particles) {
          if (p.idle) continue;
          ctx.fillStyle = p.warm ? color : dim;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
      }
    };

    if (document.fonts?.ready) document.fonts.ready.then(start).catch(start);
    else start();

    const onResize = () => { build(); };
    window.addEventListener("resize", onResize);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf.current);
      if (timer) clearInterval(timer);
      window.removeEventListener("resize", onResize);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
    };
  }, [words, hold, color, dim]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ display: "block", width: "100%", height, cursor: "crosshair" }}
    />
  );
}
