import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { MagneticButton } from "@/components/ui/MagneticButton";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-40 md:px-8">
      <Reveal className="crop relative overflow-hidden rounded-[32px] border border-line-strong bg-bg-elev px-7 py-20 text-center md:py-28">
        <div className="hairgrid absolute inset-0" aria-hidden />
        <div className="relative">
          <p className="eyebrow">Got something suspicious right now?</p>
          <h2 className="mx-auto mt-6 max-w-3xl text-[clamp(2.4rem,6vw,5.2rem)] font-medium leading-[0.98] tracking-[-0.04em]">
            Check it <span className="font-display font-normal italic text-signal">before</span> you click it.
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <MagneticButton href="/lab/link">
              Inspect a link <ArrowRight size={16} aria-hidden />
            </MagneticButton>
            <MagneticButton href="/lab/password" variant="ghost">
              Check a password
            </MagneticButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
