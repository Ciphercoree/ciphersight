import { Redacted } from "@/components/motion/Redacted";
import { Reveal } from "@/components/motion/Reveal";

export function Manifesto() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-32 md:px-8 md:py-44" aria-labelledby="manifesto-title">
      <Reveal>
        <p className="eyebrow mb-10">§ 01 — The problem</p>
      </Reveal>
      <h2
        id="manifesto-title"
        className="max-w-6xl text-[clamp(2rem,5.2vw,4.6rem)] font-medium leading-[1.08] tracking-[-0.035em]"
      >
        Scams no longer look like scams. They copy the bank&apos;s logo, the courier&apos;s
        tone and your boss&apos;s name. <Redacted className="font-display italic font-normal text-signal">The tells are still there</Redacted>{" "}
        in a hidden redirect, a domain one letter off, or a sudden deadline.{" "}
        <span className="text-muted">
          CipherSight shows you those tells,{" "}
          <Redacted className="text-fg">and explains why each one matters.</Redacted>
        </span>
      </h2>
    </section>
  );
}
