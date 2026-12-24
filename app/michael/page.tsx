import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { LiveCurve } from "@/components/live/LiveCurve";
import { MY_GIVING } from "@/lib/myGiving";

/**
 * Michael's own live page. The numbers come from lib/myGiving and today's
 * date; there is no database and nothing is collected.
 */

const title = `${MY_GIVING.name}'s curve`;
const description =
  "My own monthly giving, kept up to date, and what makes giving last. Start yours from mine.";

export const metadata: Metadata = {
  title,
  description,
  // Unlisted, like the Foundation edition: for sending to people by link.
  robots: { index: false, follow: false },
  openGraph: { title, description, url: "https://kindcurve.co.uk/michael", siteName: "Kind Curve", locale: "en_GB", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

/** Rebuilt at most hourly, so the page is right even before scripts run. */
export const revalidate = 3600;

export default function MichaelPage() {
  return (
    <>
      <LiveCurve giving={MY_GIVING} now={new Date().toISOString()} />
      <Analytics />
    </>
  );
}
