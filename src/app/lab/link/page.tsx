import type { Metadata } from "next";
import { ToolHeader } from "@/components/lab/ToolHeader";
import { LinkInspector } from "@/components/lab/LinkInspector";

export const metadata: Metadata = {
  title: "Link Inspector: check a URL before you click",
  description:
    "Take apart suspicious links: look-alike domains, punycode spoofing, hidden redirects, untrusted certificates and missing security headers, inspected safely server-side.",
  alternates: { canonical: "/lab/link" },
};

export default function LinkPage() {
  return (
    <>
      <ToolHeader index="02" title="Link" italic="Inspector">
        See where a link really goes before your browser does. We break the URL into parts,
        follow redirects from our server and read the site&apos;s certificate.
      </ToolHeader>
      <LinkInspector />
    </>
  );
}
