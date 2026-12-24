import type { Metadata } from "next";
import { LiveGift } from "@/components/foundation/LiveGift";
import { MY_FOUNDATION_GIFT } from "@/lib/foundationGift";

/**
 * One real gift to the Foundation, live, for conversations as Foundation rep.
 * The link preview picture, page counting and "unlisted" setting come from the
 * Foundation section around it.
 */

const title = "My giving to the Foundation";
const description = "My own monthly gift, matched and kept up to date, and what makes giving last. Start yours from mine.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, url: "https://kindcurve.co.uk/foundation/michael", siteName: "Kind Curve", locale: "en_GB", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

/** Rebuilt at most hourly, so the page is right even before scripts run. */
export const revalidate = 3600;

export default function FoundationMichaelPage() {
  return <LiveGift giving={MY_FOUNDATION_GIFT} now={new Date().toISOString()} />;
}
