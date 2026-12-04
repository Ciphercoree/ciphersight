"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect } from "react";

type Props = {
  /** 0–100 */
  value: number;
  tone: "safe" | "warn" | "danger" | "muted";
  label: string;
  caption?: string;
  size?: number;
};

const toneVar = { safe: "var(--safe)", warn: "var(--warn)", danger: "var(--danger)", muted: "var(--muted)" };

// Tick positions rounded to 2 decimals so server and client render identical markup.
const r2 = (n: number) => Math.round(n * 100) / 100;
const TICKS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 27) * 270 * (Math.PI / 180);
  const inner = i % 3 === 0 ? 64 : 67;
  return {
    x1: r2(100 + Math.cos(a) * 70),
    y1: r2(100 + Math.sin(a) * 70),
    x2: r2(100 + Math.cos(a) * inner),
    y2: r2(100 + Math.sin(a) * inner),
  };
});

/** A 270° arc gauge whose needle and number animate to the new value. */
export function Gauge({ value, tone, label, caption, size = 220 }: Props) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const display = useTransform(mv, (v) => Math.round(v).toString());
  const r = 84;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const dash = useTransform(mv, (v) => `${(arc * v) / 100} ${c}`);

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [value, mv, reduce]);

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(value)} out of 100`}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 rotate-[135deg]" aria-hidden>
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--line-strong)" strokeWidth="2" strokeDasharray={`${arc} ${c}`} />
        <motion.circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={toneVar[tone]}
          strokeWidth="6"
          strokeLinecap="round"
          style={{ strokeDasharray: dash }}
        />
        {/* tick marks */}
        {TICKS.map((t, i) => (
          <line key={i} {...t} stroke="var(--line-strong)" strokeWidth="1" />
        ))}
      </svg>
      <div className="relative text-center">
        <motion.p className="font-mono text-5xl tracking-tight" style={{ color: toneVar[tone] }}>
          {display}
        </motion.p>
        <p className="mt-1 text-sm font-medium">{label}</p>
        {caption && <p className="mt-0.5 font-mono text-[0.68rem] uppercase tracking-widest text-muted">{caption}</p>}
      </div>
    </div>
  );
}
