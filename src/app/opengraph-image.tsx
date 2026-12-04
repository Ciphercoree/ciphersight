import { ImageResponse } from "next/og";

export const alt = "CipherSight: Trust, verified.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0b0b0a",
          color: "#f2ede4",
          backgroundImage:
            "linear-gradient(to right, rgba(242,237,228,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(242,237,228,0.07) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30 }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: "#ffb224" }} />
          CipherSight
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 136, letterSpacing: -6, lineHeight: 1 }}>Trust,</div>
          <div style={{ fontSize: 136, letterSpacing: -6, lineHeight: 1, color: "#ffb224", fontStyle: "italic" }}>verified.</div>
        </div>
        <div style={{ display: "flex", gap: 36, fontSize: 26, color: "#9a958c" }}>
          <span>Password Lab</span>
          <span>Link Inspector</span>
          <span>Scam Analyzer</span>
        </div>
      </div>
    ),
    size,
  );
}
