import type { Anatomy, Signal } from "@/lib/url-analysis";
import type { Certificate, Hop } from "@/lib/net/probe";

/** Shape returned by POST /api/inspect-link. Shared by the server and the UI. */
export type HeaderCheck = { name: string; present: boolean; why: string };

export type LinkReport = {
  input: string;
  url: string;
  host: string;
  unicodeHost: string | null;
  registrableDomain: string;
  anatomy: Anatomy;
  risk: number;
  verdict: "clean" | "caution" | "danger";
  signals: Signal[];
  probe:
    | { status: "skipped" }
    | { status: "failed"; message: string; hops: Hop[] }
    | {
        status: "ok";
        hops: Hop[];
        finalUrl: string;
        finalStatus: number;
        address: string;
        certificate: Certificate | null;
        headers: HeaderCheck[];
        timingMs: number;
      };
};
