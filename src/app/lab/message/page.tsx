import type { Metadata } from "next";
import { ToolHeader } from "@/components/lab/ToolHeader";
import { MessageAnalyzer } from "@/components/lab/MessageAnalyzer";

export const metadata: Metadata = {
  title: "Scam Analyzer: is this message a scam?",
  description:
    "Paste a suspicious email, text or DM. Get a clear verdict, the exact lines that are red flags, and what to do next, powered by Claude.",
  alternates: { canonical: "/lab/message" },
};

export default function MessagePage() {
  return (
    <>
      <ToolHeader index="03" title="Scam" italic="Analyzer">
        Paste the message that made you hesitate. Claude reads it like a fraud analyst, quotes the
        exact lines that give it away and tells you what to do next.
      </ToolHeader>
      <MessageAnalyzer />
    </>
  );
}
