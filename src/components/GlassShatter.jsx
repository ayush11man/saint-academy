import { useEffect, useMemo, useRef, useState } from "react";

/**
 * GlassShatter
 * A pane of glass laid over a section. As you scroll past, it breaks into
 * shards that rotate and fall away, revealing what is underneath.
 *
 * The shards are real polygons, not an image: the pane is cut radially from
 * an off-centre impact point, so the pieces are narrow near the strike and
 * wide at the edges — the way glass actually goes. Each shard then carries
 * its own drift, spin and delay, which is what stops it reading as one
 * rectangle sliding off.
 */
export default function GlassShatter({
  impact = { x: 62, y: 34 },
  rings = [14, 34, 60, 100],
  slices = 13,
  children,
}) {
  const hostRef = useRef(null);
  const [progress, setProgress] = useState(0);

  // Cut the pane once. Radial slices x concentric rings = shards.
  const shards = useMemo(() => {
    const out = [];
    const jitter = (seed) => ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;

    const at = (angleDeg, r) => {
      const a = (angleDeg * Math.PI) / 180;
      // push well past the pane so the outer ring always covers the corners
      return [impact.x + Math.cos(a) * r * 1.5, impact.y + Math.sin(a) * r * 1.5];
    };

    for (let s = 0; s < slices; s++) {
      const a0 = (360 / slices) * s + jitter(s + 1) * 12 - 6;
      const a1 = (360 / slices) * (s + 1) + jitter(s + 7) * 12 - 6;
      for (let r = 0; r < rings.length; r++) {
        const rIn = r === 0 ? 0 : rings[r - 1] * (0.85 + jitter(s * 9 + r) * 0.3);
        const rOut = rings[r] * (0.85 + jitter(s * 5 + r * 3) * 0.3);
        const pts =
          r === 0
            ? [at(a0, 0), at(a0, rOut), at(a1, rOut)]
            : [at(a0, rIn), at(a0, rOut), at(a1, rOut), at(a1, rIn)];
        const clip = `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(",")})`;

        const dir = ((a0 + a1) / 2) * (Math.PI / 180);
        const far = (r + 1) / rings.length;          // outer shards travel further
        out.push({
          clip,
          dx: Math.cos(dir) * (60 + jitter(s + r * 11) * 150) * far,
          dy: Math.sin(dir) * (40 + jitter(s + r * 17) * 90) * far + 90 * far,
          rot: (jitter(s * 3 + r) - 0.5) * 70,
          delay: far * 0.32 + jitter(s * 13 + r) * 0.14,   // near the strike first
          tint: jitter(s * 23 + r),
        });
      }
    }
    return out;
  }, [impact.x, impact.y, rings, slices]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = host.getBoundingClientRect();
        // 0 while the section fills the view, 1 once it has scrolled a screen away
        const p = Math.min(1, Math.max(0, -r.top / (window.innerHeight * 0.85)));
        setProgress(p);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={hostRef} style={{ position: "relative" }}>
      {children}

      <div
        aria-hidden="true"
        style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          zIndex: 3, overflow: "hidden",
          // the pane is clear until it goes: the light only catches it as it cracks
          opacity: progress <= 0 ? 0 : Math.min(1, progress / 0.10),
        }}
      >
        {shards.map((s, i) => {
          const t = Math.min(1, Math.max(0, (progress - s.delay) / (1 - s.delay)));
          const e = t * t * (3 - 2 * t);                 // smoothstep
          return (
            <div
              key={i}
              style={{
                position: "absolute", inset: 0,
                clipPath: s.clip, WebkitClipPath: s.clip,
                background: `linear-gradient(${120 + s.tint * 140}deg,
                  rgba(244,239,230,${0.016 + s.tint * 0.022}) 0%,
                  rgba(224,122,63,${0.012 + s.tint * 0.018}) 48%,
                  rgba(14,13,11,0) 100%)`,
                borderTop: `1px solid rgba(244,239,230,${0.05 + s.tint * 0.07})`,
                borderLeft: `1px solid rgba(224,122,63,${0.04 + s.tint * 0.06})`,
                transform: `translate3d(${s.dx * e}px, ${s.dy * e}px, 0) rotate(${s.rot * e}deg) scale(${1 - e * 0.1})`,
                opacity: 1 - e,
                willChange: e > 0 && e < 1 ? "transform, opacity" : "auto",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
