const items = [
  "Breached passwords",
  "Look-alike domains",
  "Punycode spoofing",
  "Redirect chains",
  "Missing security headers",
  "Expiring certificates",
  "Urgency pressure",
  "Gift-card demands",
  "Credential harvesting",
  "Impersonation",
];

/** A slow ticker listing what the lab checks for. Purely decorative. */
export function Ticker() {
  const row = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-line py-5" aria-label="What CipherSight checks for">
      <ul className="sr-only">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <div aria-hidden className="marquee-track flex w-max gap-10 whitespace-nowrap font-mono text-sm uppercase tracking-[0.14em] text-muted">
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-10">
            {item}
            <span className="text-signal">✕</span>
          </span>
        ))}
      </div>
    </div>
  );
}
