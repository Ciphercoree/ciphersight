"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { KeyRound, Link2, MessageSquareWarning } from "lucide-react";

const tabs = [
  { href: "/lab/password", label: "Password Lab", icon: KeyRound },
  { href: "/lab/link", label: "Link Inspector", icon: Link2 },
  { href: "/lab/message", label: "Scam Analyzer", icon: MessageSquareWarning },
];

export function LabNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Lab tools" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className="flex w-max gap-1 rounded-full border border-line bg-bg-elev p-1">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2.5 text-sm transition-colors ${
                  active ? "text-signal-ink" : "text-muted hover:text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="lab-tab"
                    className="absolute inset-0 -z-10 rounded-full bg-signal"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <Icon size={15} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
