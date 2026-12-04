import { SplitText } from "@/components/motion/SplitText";

type Props = { index: string; title: string; italic: string; children: React.ReactNode };

export function ToolHeader({ index, title, italic, children }: Props) {
  return (
    <header className="mb-12 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
      <div>
        <p className="eyebrow mb-5">Tool {index} / 03</p>
        <h1 className="text-[clamp(2.8rem,7vw,6rem)] font-medium leading-[0.95] tracking-[-0.045em]">
          <SplitText text={title} />{" "}
          <SplitText text={italic} delay={0.15} className="font-display font-normal italic text-signal" />
        </h1>
      </div>
      <p className="max-w-md leading-relaxed text-muted md:justify-self-end">{children}</p>
    </header>
  );
}
