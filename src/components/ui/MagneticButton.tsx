"use client";

import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useRef } from "react";

type Props = {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost";
  className?: string;
};

const styles = {
  primary: "bg-signal text-signal-ink hover:shadow-[0_10px_40px_-8px_var(--signal)]",
  ghost: "border border-line-strong text-fg hover:border-fg",
};

// Created once at module level; creating it during render would remount on every update.
const MotionLink = motion.create(Link);

/** A link-button that leans toward the pointer, like it is being pulled by a magnet. */
export function MagneticButton({ href, children, variant = "primary", className = "" }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 18 });
  const sy = useSpring(y, { stiffness: 260, damping: 18 });

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.28);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.36);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <MotionLink
      ref={ref}
      href={href}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ x: sx, y: sy }}
      className={`group inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-medium transition-[box-shadow,border-color] duration-300 ${styles[variant]} ${className}`}
    >
      {children}
    </MotionLink>
  );
}
