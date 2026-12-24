import { ImageResponse } from "next/og";
import { MY_KIND_CURVE } from "@/lib/myGiving";
import { ringArcs } from "@/lib/portfolio";

/**
 * The card people see when the link is pasted into WhatsApp, Teams or email:
 * a face inside the ring of what he gives to. It carries no amounts.
 */
export const runtime = "edge";
export const alt = `${MY_KIND_CURVE.name}'s Kind Curve`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RING = { radius: 42, stroke: 13, gap: 3 };

function ring(): string {
  const around = 2 * Math.PI * RING.radius;
  const arcs = ringArcs(MY_KIND_CURVE.charities.map((c) => c.gift.monthly), RING)
    .map(
      (a, i) =>
        `<circle cx="50" cy="50" r="${RING.radius}" fill="none" stroke="${MY_KIND_CURVE.charities[i].colour}" stroke-width="${RING.stroke}" stroke-linecap="round" stroke-dasharray="${a.dash.toFixed(2)} ${(around - a.dash).toFixed(2)}" stroke-dashoffset="${(-a.offset).toFixed(2)}" transform="rotate(-90 50 50)"/>`
    )
    .join("");
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="470" height="470">${arcs}</svg>`)}`;
}

export default async function OgImage() {
  // The face matters: this card is the invitation people actually see.
  const photo = await fetch(new URL("../../public/michael.jpg", import.meta.url)).then((r) => r.arrayBuffer());
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "#0b3b45", color: "#FFF9EB", fontFamily: "sans-serif", padding: "0 72px" }}>
        <div style={{ display: "flex", position: "relative", width: 470, height: 470 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={ring()} width={470} height={470} />
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={photo as unknown as string} width={292} height={292} style={{ position: "absolute", left: 89, top: 89, borderRadius: 146 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 64 }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05 }}>{`${MY_KIND_CURVE.name}'s`}</div>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05 }}>Kind Curve</div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 22, opacity: 0.85 }}>What I give to, every month.</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
