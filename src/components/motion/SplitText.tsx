"use client";

import { motion, useReducedMotion } from "motion/react";

type Props = {
  text: string;
  className?: string;
  delay?: number;
  /** Stagger between characters, in seconds. */
  stagger?: number;
};

/**
 * Character-by-character reveal. Each word stays unbreakable so line wrapping
 * behaves like normal text. Screen readers get the plain string once.
 */
export function SplitText({ text, className, delay = 0, stagger = 0.028 }: Props) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  let index = 0;

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, w) => (
          <span key={w} className="inline-block whitespace-nowrap">
            {[...word].map((ch) => {
              const i = index++;
              return (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <motion.span
                    className="inline-block"
                    initial={reduce ? false : { y: "110%", rotate: 6 }}
                    animate={{ y: "0%", rotate: 0 }}
                    transition={{ duration: 0.9, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {ch}
                  </motion.span>
                </span>
              );
            })}
            {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        ))}
      </span>
    </span>
  );
}
