"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { SignalField } from "@/components/hero/SignalField";
import { SplitText } from "@/components/motion/SplitText";
import { MagneticButton } from "@/components/ui/MagneticButton";

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  // As you scroll away, the headline drifts up and the field recedes
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "-18%"]);
  const fieldOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0]);
  const fieldScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.08]);

  return (
    <section ref={ref} className="relative flex min-h-[100svh] items-end overflow-hidden pb-14 pt-28 md:pb-20">
      <motion.div className="absolute inset-0" style={{ opacity: fieldOpacity, scale: fieldScale }}>
        <SignalField />
        <div className="scanline" aria-hidden />
      </motion.div>
      {/* soft vignette so the type always has contrast */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_75%,var(--bg)_10%,transparent_60%)]"
      />

      <motion.div style={{ y }} className="relative mx-auto w-full max-w-7xl px-5 md:px-8">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="eyebrow mb-6 flex items-center gap-3"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-safe opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-safe" />
          </span>
          Digital trust lab · 3 live tools
        </motion.p>

        <h1 className="max-w-5xl text-[clamp(3.2rem,10vw,9.5rem)] font-medium leading-[0.92] tracking-[-0.045em]">
          <SplitText text="Trust," delay={0.15} />
          <br />
          <SplitText text="verified." delay={0.35} className="font-display font-normal italic tracking-[-0.02em] text-signal" />
        </h1>

        <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-md text-lg leading-relaxed text-muted"
          >
            Before you type a password, click a link or reply to a message, check it here.
            CipherSight explains what it finds in plain language, and your data stays with you.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.05, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-3"
          >
            <MagneticButton href="/lab/message">
              Analyze a message
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden />
            </MagneticButton>
            <MagneticButton href="#lab" variant="ghost">
              Explore the lab
              <ArrowDownRight size={16} aria-hidden />
            </MagneticButton>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
