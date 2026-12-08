"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { KCLogo } from "@/components/KCLogo";
import { Card, PageShell } from "@/components/ui/shared";
import {
  SplitDonut,
  SplitLegend,
  SignUpButton,
  FoundationDisclaimer,
} from "@/components/foundation/FoundationShared";
import { decodeSplit, cleanName, encodeSplit, DEFAULT_SPLIT } from "@/lib/foundation";

/**
 * A shared curve. Shows someone's split across the Foundation's themes (never
 * an amount) and lets the viewer start their own from it.
 */
export default function SharedCurveClient() {
  const [split, setSplit] = useState<number[] | null>(null);
  const [name, setName] = useState("");
  const [valid, setValid] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = decodeSplit(params.get("s"));
    setValid(Boolean(s));
    setSplit(s ?? [...DEFAULT_SPLIT]);
    setName(cleanName(params.get("n")));
  }, []);

  if (!split) return <PageShell>{null}</PageShell>;

  const forkParams = new URLSearchParams({ s: encodeSplit(split) });
  if (name) forkParams.set("from", name);

  return (
    <PageShell>
      <div className="min-h-screen flex flex-col items-center text-center py-14">
        <KCLogo size={56} />
        <p className="text-[12px] uppercase tracking-[0.14em] text-kc-teal dark:text-kc-cyan mt-5 mb-2">
          Foundation edition
        </p>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[28px] font-normal tracking-tight mb-3"
        >
          {name ? `${name}'s giving stands for` : "This giving stands for"}
        </motion.h1>
        <p className="text-gray-500 dark:text-gray-400 text-[15px] mb-6 max-w-[400px] leading-relaxed">
          A monthly gift to the Foundation, matched.
          Only the split is shared, never the amount.
        </p>

        {!valid && (
          <p className="text-[13px] text-kc-coral mb-4">
            This link didn&apos;t carry a readable split, so an even one is shown.
          </p>
        )}

        <Card className="w-full mb-6 text-left">
          <SplitDonut split={split} size={200} />
          <div className="mt-4">
            <SplitLegend split={split} />
          </div>
        </Card>

        <Link
          href={`/foundation?${forkParams.toString()}`}
          className="w-full py-4 px-6 rounded-full font-semibold text-base bg-gradient-to-r from-kc-teal to-kc-cyan text-white shadow-[0_4px_16px_rgba(38,125,145,0.3)]"
        >
          Start mine from this
        </Link>
        <Link
          href="/foundation"
          className="w-full py-3.5 rounded-full border border-[#e8e4da] dark:border-kc-border bg-white dark:bg-kc-card text-gray-600 dark:text-gray-300 text-[15px] mt-2.5"
        >
          Start from scratch
        </Link>

        <div className="w-full mt-6">
          <SignUpButton variant="secondary" />
        </div>

        <FoundationDisclaimer />
      </div>
    </PageShell>
  );
}
