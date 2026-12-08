import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";

export const metadata: Metadata = {
  title: "Kind Curve — Foundation edition",
  description:
    "See what a steady monthly gift to the Foundation adds up to once it's matched, what it costs through payroll, and share what your giving stands for. A concept demonstration; no money moves.",
  // Unlisted: shared by link in conversations, kept out of search results.
  robots: { index: false, follow: false },
  openGraph: {
    title: "Kind Curve — Foundation edition",
    description:
      "Your monthly gift, matched, and kept going. Start your curve from a colleague's.",
    url: "https://kindcurve.co.uk/foundation",
    siteName: "Kind Curve",
    // Open Graph image is provided by app/foundation/opengraph-image.tsx.
    locale: "en_GB",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kind Curve — Foundation edition",
    description: "Your monthly gift, matched, and kept going.",
  },
};

export default function FoundationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      {/* Cookieless page-view counting, scoped to the Foundation edition. */}
      <Analytics />
    </>
  );
}
