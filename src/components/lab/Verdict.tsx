import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";

export type VerdictTone = "safe" | "warn" | "danger";

const map = {
  safe: { Icon: ShieldCheck, cls: "text-safe border-safe/40 bg-safe/10" },
  warn: { Icon: ShieldQuestion, cls: "text-warn border-warn/40 bg-warn/10" },
  danger: { Icon: ShieldAlert, cls: "text-danger border-danger/40 bg-danger/10" },
};

export function VerdictBadge({ tone, children }: { tone: VerdictTone; children: React.ReactNode }) {
  const { Icon, cls } = map[tone];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${cls}`}>
      <Icon size={16} aria-hidden />
      {children}
    </span>
  );
}

export const severityDot: Record<string, string> = {
  high: "bg-danger",
  medium: "bg-warn",
  low: "bg-warn/60",
  info: "bg-muted",
};
