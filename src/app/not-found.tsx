import { MagneticButton } from "@/components/ui/MagneticButton";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-4xl flex-col items-start justify-center px-5 pt-24 md:px-8">
      <p className="eyebrow">Error 404 · page not found</p>
      <h1 className="mt-6 text-[clamp(3rem,9vw,7rem)] font-medium leading-[0.95] tracking-[-0.045em]">
        This page is <span className="relative inline-block font-display font-normal italic">
          <span className="absolute inset-x-[-0.05em] inset-y-[0.12em] rounded-[2px] bg-[var(--redact)]" aria-hidden />
          <span className="sr-only">classified</span>
        </span>
        .
      </h1>
      <p className="mt-6 max-w-md text-lg text-muted">
        Or it never existed. If someone sent you this link, that alone is worth a second look.
      </p>
      <div className="mt-10">
        <MagneticButton href="/">Back to safety</MagneticButton>
      </div>
    </div>
  );
}
