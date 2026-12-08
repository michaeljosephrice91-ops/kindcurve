import { ImageResponse } from "next/og";

/**
 * Branded Open Graph card for the Foundation edition. Applies to /foundation
 * and its child routes (including shared /foundation/c links), so a pasted
 * link shows a proper card in Teams, WhatsApp or email. Per-link personalised
 * text lives in each route's title/description; this image is the backdrop.
 *
 * Query params aren't available to this file convention, so the image stays
 * generic on purpose — it carries no amount and no personal data.
 */
export const runtime = "edge";
export const alt = "Kind Curve — Foundation edition";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #0b3b45 0%, #267D91 55%, #22d3ee 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              letterSpacing: 6,
              textTransform: "uppercase",
              opacity: 0.85,
            }}
          >
            Kind Curve · Foundation edition
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>
            Your monthly gift, matched,
          </div>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>
            and kept going.
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 28, opacity: 0.9 }}>
          A concept demonstration. No payment, no money moves.
        </div>
      </div>
    ),
    { ...size }
  );
}
