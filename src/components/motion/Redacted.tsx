"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/**
 * The signature motif: a phrase starts hidden under a black redaction bar.
 * As you scroll, the bar retracts and the phrase is "declassified".
 */
export function Redacted({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "start 45%"] });
  const scaleX = useTransform(scrollYProgress, [0, 1], [1, 0]);

  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      <span>{children}</span>
      {!reduce && (
        <motion.span
          aria-hidden
          className="absolute inset-x-[-0.08em] inset-y-[0.12em] origin-right rounded-[2px] bg-[var(--redact)]"
          style={{ scaleX }}
        />
      )}
    </span>
  );
}
