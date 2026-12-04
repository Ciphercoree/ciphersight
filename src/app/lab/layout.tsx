import { LabNav } from "@/components/lab/LabNav";

export default function LabLayout({ children }: LayoutProps<"/lab">) {
  return (
    <div className="relative">
      <div className="hairgrid pointer-events-none absolute inset-x-0 top-0 h-[520px]" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 pt-28 md:px-8 md:pt-32">
        <LabNav />
        <div className="mt-12">{children}</div>
      </div>
    </div>
  );
}
