import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { MyKindCurvePage } from "@/components/live/MyKindCurvePage";
import { MY_KIND_CURVE } from "@/lib/myGiving";

/**
 * Michael's own Kind Curve, live. The numbers come from lib/myGiving and
 * today's date; there is no database and nothing is collected.
 */

const title = `${MY_KIND_CURVE.name}'s Kind Curve`;
const description = "The charities I give to each month, how I split it, and how it adds up. Then build yours.";

export const metadata: Metadata = {
  title,
  description,
  // Unlisted: for sending to people by link.
  robots: { index: false, follow: false },
  openGraph: { title, description, url: "https://kindcurve.co.uk/michael", siteName: "Kind Curve", locale: "en_GB", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

/** Rebuilt at most hourly, so the page is right even before scripts run. */
export const revalidate = 3600;

export default function MichaelPage() {
  return (
    <>
      <MyKindCurvePage mine={MY_KIND_CURVE} now={new Date().toISOString()} />
      <Analytics />
    </>
  );
}
