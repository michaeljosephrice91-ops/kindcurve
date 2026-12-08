import type { Metadata } from "next";
import { cleanName } from "@/lib/foundation";
import SharedCurveClient from "./SharedCurveClient";

/**
 * Server wrapper for the shared curve. Its only job is per-link Open Graph
 * metadata so the link looks right pasted into Teams, WhatsApp or email —
 * personalised with the sharer's first name when present. The interactive UI
 * lives in SharedCurveClient. Never includes the amount.
 */
export function generateMetadata({
  searchParams,
}: {
  searchParams: { n?: string };
}): Metadata {
  const name = cleanName(searchParams?.n);
  const title = name
    ? `${name}'s giving — Kind Curve Foundation edition`
    : "A giving curve — Kind Curve Foundation edition";
  const description = name
    ? `See what ${name}'s monthly gift to the Foundation stands for, and start your own from it. Matched giving; a concept demonstration.`
    : "A matched monthly gift to the Foundation. See what it stands for and start your own. A concept demonstration.";

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      siteName: "Kind Curve",
      locale: "en_GB",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function SharedCurvePage() {
  return <SharedCurveClient />;
}
