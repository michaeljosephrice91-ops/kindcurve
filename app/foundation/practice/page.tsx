"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BackButton, Card, PageShell } from "@/components/ui/shared";
import {
  Toggle,
  Stat,
  PracticeProgress,
  FoundationDisclaimer,
} from "@/components/foundation/FoundationShared";
import { practiceResult, buildPracticeCurve, gbp, gbp2, YEARS, FEATURES } from "@/lib/foundation";

// Lazy-load the whole chart as one unit (see components/FoundationCurveChart.tsx).
const FoundationCurveChart = dynamic(
  () => import("@/components/FoundationCurveChart"),
  { ssr: false }
);

/**
 * Practice view: what a whole practice's monthly giving adds up to, against a
 * target. Built for the practice's Foundation rep making the payroll-giving
 * case to colleagues. Every figure is an input; nothing is stored.
 */
export default function PracticePage() {
  const [headcount, setHeadcount] = useState(66);
  const [uptakePct, setUptakePct] = useState(50);
  const [avgMonthly, setAvgMonthly] = useState(10);
  const [matched, setMatched] = useState(true);
  const [target, setTarget] = useState(50000);

  const inputs = useMemo(
    () => ({ headcount, uptakePct, avgMonthly, matched, target }),
    [headcount, uptakePct, avgMonthly, matched, target]
  );

  const r = useMemo(() => practiceResult(inputs), [inputs]);
  const curve = useMemo(() => buildPracticeCurve(inputs), [inputs]);

  const pct = Math.min(100, r.pctOfTarget);

  return (
    <PageShell>
      <BackButton href="/foundation" />
      <p className="text-[12px] uppercase tracking-[0.14em] text-kc-teal dark:text-kc-cyan mb-2">
        Foundation edition
      </p>
      <h1 className="text-[28px] font-bold mb-2">Your practice&apos;s curve</h1>
      <p className="text-gray-500 dark:text-gray-400 text-[15px] mb-6 leading-relaxed">
        What steady monthly giving across a practice adds up to in a year.
      </p>

      {/* Live progress toward the target (flag off by default). Figures are
          updated by hand in lib/foundation PRACTICE_PROGRESS. */}
      {FEATURES.practiceProgress && <PracticeProgress />}

      <Card className="mb-4 space-y-5">
        <NumberSlider
          label="People in the practice"
          value={headcount}
          onChange={setHeadcount}
          min={1}
          max={300}
          step={1}
          format={(v) => `${v}`}
        />
        <NumberSlider
          label="Giving monthly"
          value={uptakePct}
          onChange={setUptakePct}
          min={0}
          max={100}
          step={5}
          format={(v) => `${v}% · ${Math.round((headcount * v) / 100)} people`}
        />
        <NumberSlider
          label="Average monthly gift"
          value={avgMonthly}
          onChange={setAvgMonthly}
          min={1}
          max={100}
          step={1}
          format={(v) => `£${v}`}
        />
        <div>
          <p className="text-[15px] font-medium mb-1.5">Annual target</p>
          <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-[#e8e4da] dark:border-kc-border">
            <span className="text-gray-400 font-bold">£</span>
            <input
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              value={target}
              onChange={(e) => setTarget(Math.max(0, parseFloat(e.target.value) || 0))}
              className="flex-1 bg-transparent outline-none text-[17px] font-semibold"
            />
          </div>
          <p className="text-[12.5px] text-gray-400 mt-1.5">
            Compared with money the practice raises, before any match.
          </p>
        </div>
        <div className="border-t border-[#e8e4da] dark:border-kc-border pt-2">
          <Toggle
            checked={matched}
            onChange={setMatched}
            label="Matched"
            hint="£2 for every £1 in a giver's first year, then £1 for £1."
          />
        </div>
      </Card>

      <Card className="mb-4">
        <div className="grid grid-cols-3 gap-3 mb-5">
          <Stat label="Raised a year" value={gbp(r.raised)} />
          <Stat label={matched ? "Year 1, matched" : "Reaches"} value={gbp(r.withMatchYear1)} accent />
          <Stat label={matched ? "After, matched" : "Reaches"} value={gbp(r.withMatchOngoing)} />
        </div>

        <div className="flex items-center justify-between text-[13px] mb-1.5">
          <span className="text-gray-500 dark:text-gray-400">Towards {gbp(target)}</span>
          <span className="font-semibold tabular-nums">{Math.round(r.pctOfTarget)}%</span>
        </div>
        <div className="h-3 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-kc-teal to-kc-green transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        {target > 0 && r.raised < target && (
          <div className="mt-5 space-y-2 text-[14px] leading-relaxed">
            <p>
              At {gbp(avgMonthly)} a month, the target needs{" "}
              <span className="font-semibold text-kc-teal dark:text-kc-cyan">
                {r.giversNeeded} people
              </span>{" "}
              giving
              {r.giversNeeded > headcount && <> (more than the practice has)</>}.
            </p>
            {r.givers > 0 && (
              <p>
                With {r.givers} people giving, it needs an average of{" "}
                <span className="font-semibold text-kc-teal dark:text-kc-cyan">
                  {gbp2(r.giftNeeded)}
                </span>{" "}
                a month each.
              </p>
            )}
          </div>
        )}
        {target > 0 && r.raised >= target && (
          <p className="mt-5 text-[14px] font-medium text-kc-teal dark:text-kc-cyan">
            Target met.
          </p>
        )}
      </Card>

      <Card className="mb-4 !px-3">
        <p className="text-[13px] font-medium text-gray-500 dark:text-gray-400 mb-2 px-2">
          Over {YEARS} years, if this giving holds
        </p>
        <FoundationCurveChart
          data={curve}
          showMatch={matched}
          showCost={false}
          giveLabel="Raised by the practice"
        />
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 mt-2">
          {matched && (
            <span className="flex items-center gap-1.5 text-[12.5px] text-gray-500 dark:text-gray-400">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-kc-green" />
              Reaching the Foundation (with match)
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[12.5px] text-gray-500 dark:text-gray-400">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-kc-teal" />
            Raised by the practice
          </span>
        </div>
        <p className="text-[12.5px] text-gray-400 mt-3 px-2 leading-relaxed">
          Year one is steeper: a giver&apos;s first year is matched £2 for every
          £1, then £1 for £1. Illustrative — nothing here moves money.
        </p>
      </Card>

      <Link
        href="/foundation"
        className="block text-center text-[14px] text-kc-teal dark:text-kc-cyan underline underline-offset-2 mt-6"
      >
        Build a personal curve
      </Link>
      {FEATURES.foundationOverview && (
        <Link
          href="/foundation/overview"
          className="block text-center text-[14px] text-kc-teal dark:text-kc-cyan underline underline-offset-2 mt-3"
        >
          Foundation-wide view
        </Link>
      )}

      <FoundationDisclaimer />
    </PageShell>
  );
}

function NumberSlider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[15px] font-medium">{label}</span>
        <span className="text-[15px] font-semibold tabular-nums text-kc-teal dark:text-kc-cyan">
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: "#267D91" }}
        aria-label={label}
      />
    </div>
  );
}
