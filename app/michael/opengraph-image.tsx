import { ImageResponse } from "next/og";
import { MY_GIVING } from "@/lib/myGiving";

/**
 * The card people see when the link is pasted into WhatsApp, Teams or email.
 * It carries a first name and a photo, and no amount.
 */
export const runtime = "edge";
export const alt = `${MY_GIVING.name}'s curve`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BARS = Array.from({ length: 12 }, (_, i) => 24 + i * 21);

export default async function OgImage() {
  // The face matters: this card is the invitation people actually see.
  const photo = await fetch(new URL("../../public/michael.jpg", import.meta.url)).then((r) => r.arrayBuffer());
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0b3b45", color: "#FFF9EB", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 360, display: "flex", alignItems: "flex-end" }}>
          {BARS.map((h, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", width: 92, marginLeft: 8, opacity: i < 5 ? 1 : 0.32 }}>
              <div style={{ display: "flex", height: (h * 2) / 3, background: "#4BB78F" }} />
              <div style={{ display: "flex", height: h / 3, background: "#FFF9EB" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", padding: "56px 64px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={photo as unknown as string} width={232} height={232} style={{ borderRadius: 116 }} />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 44, marginTop: 34 }}>
            <div style={{ display: "flex", fontSize: 88, fontWeight: 700, letterSpacing: -3 }}>{`${MY_GIVING.name}'s curve`}</div>
            <div style={{ display: "flex", fontSize: 36, marginTop: 6, opacity: 0.85 }}>My own giving, kept up to date.</div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
