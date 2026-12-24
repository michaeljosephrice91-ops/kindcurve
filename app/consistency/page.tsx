"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useKindCurveStore } from "@/lib/store";
import {
  runEngine,
  DEFAULT_ENGINE_PARAMS,
  type EngineParams,
} from "@/lib/compoundingEngine";
import { EVIDENCE, averageGiving } from "@/lib/steadyGiving";
import { buildCharityProfiles } from "@/lib/demoData";
import { BackButton, TealButton, SecondaryButton, Card, PageShell } from "@/components/ui/shared";
import { ProgressBar } from "@/components/ProgressBar";
import { groupImpactByUnit, charityCountLabel } from "@/lib/impactSummary";

// Lazy-load the whole chart as one unit (see components/ImpactChart.tsx).
const ImpactChart = dynamic(() => import("@/components/ImpactChart"), {
  ssr: false,
});

export default function ConsistencyPage() {
  const router = useRouter();
  const { monthlyGift, charities } = useKindCurveStore();

  // Build engine-ready profiles from the user's portfolio + demo impact data.
  const charityProfiles = useMemo(
    () => buildCharityProfiles(charities),
    [charities]
  );

  // The visitor's own curve over 10 years, if they keep going.
  const engineResult = useMemo(() => {
    const params: EngineParams = {
      ...DEFAULT_ENGINE_PARAMS,
      monthly_amount: monthlyGift,
      duration_months: 120,
    };
    return runEngine(params, charityProfiles);
  }, [monthlyGift, charityProfiles]);

  // Like for like: two average givers, the same yearly amount, no uplift on
  // either side. The only difference is how many are still giving.
  const averages = useMemo(() => averageGiving(monthlyGift, 10), [monthlyGift]);
  const chartData = averages.map((a) => ({
    year: `Yr ${a.year}`,
    monthly: Math.round(a.monthly),
    onceAYear: Math.round(a.onceAYear),
  }));
  const tenYears = averages[averages.length - 1];

  // Projected outcomes, grouped by impact unit (see lib/impactSummary.ts for
  // why raw impact numbers are not ranked against each other).
  const impactGroups = useMemo(() => {
    const firstFiveYears = engineResult.months.filter((m) => m.month <= 60);
    const fiveYearTotals = engineResult.charity_totals.map((ct) => {
      // Impact AND money must be summed over the same window, or the card
      // reports a 5-year outcome against a 10-year figure.
      let impact = 0;
      let donated = 0;
      for (const m of firstFiveYears) {
        const ci = m.charity_impacts.find((c) => c.charity_id === ct.charity_id);
        if (ci) {
          impact += ci.impact;
          donated += ci.donation;
        }
      }
      return { ...ct, total_impact: impact, total_donated: donated };
    });
    return groupImpactByUnit(fiveYearTotals);
  }, [engineResult]);

  // 5-year snapshot
  const fiveYearSummary = engineResult.yearly_summaries[4]; // Year 5
  const oneYearSummary = engineResult.yearly_summaries[0]; // Year 1

  return (
    <PageShell>
      <BackButton href="/pie" />
      <ProgressBar currentStep={5} />

      <h1 className="text-[26px] font-bold mt-3 mb-2">The power of consistency</h1>
      <p className="text-[15px] leading-relaxed text-gray-500 dark:text-gray-400 mb-6">
        People who give monthly end up giving more, because more of them are still
        giving.
      </p>

      {/* Main comparison chart */}
      <Card className="mb-3 !p-5">
        <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-2">
          What the average giver has given, at £{(monthlyGift * 12).toLocaleString()} a
          year
        </p>
        <div className="flex gap-4 mb-3">
          <span className="flex items-center gap-1.5 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-kc-teal to-kc-green inline-block" />
            Every month
          </span>
          <span className="flex items-center gap-1.5 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-kc-coral inline-block" />
            Once a year
          </span>
        </div>
        <ImpactChart data={chartData} height={280} />
        <p className="text-[13px] leading-relaxed text-gray-500 dark:text-gray-400 mt-3">
          One gift a year starts ahead. Monthly passes it as fewer people come
          back, and after ten years it&apos;s{" "}
          <span className="font-semibold text-kc-teal dark:text-kc-cyan">
            {(tenYears.monthly / tenYears.onceAYear).toFixed(1)}×
          </span>{" "}
          as much.
        </p>
        <p className="text-[11px] leading-relaxed text-gray-400 dark:text-gray-500 mt-3 pt-2 border-t border-[#f0ebe0] dark:border-kc-border">
          Assumes {EVIDENCE.directDebitStop.value * 100}% of direct debits are
          cancelled each month, a{" "}
          <a
            href={EVIDENCE.directDebitStop.url}
            className="underline underline-offset-2"
          >
            UK benchmark from 2019
          </a>
          , and {Math.round(EVIDENCE.givesAgainNextYear.value * 100)}% of donors give
          again the next year, from{" "}
          <a
            href={EVIDENCE.givesAgainNextYear.url}
            className="underline underline-offset-2"
          >
            US figures for 2025
          </a>
          . Some of the gap will be down to who signs up to give monthly.
        </p>
      </Card>

      {/* Concrete outcomes — powered by real engine */}
      {impactGroups.length > 0 && (
        <Card className="mb-3 !p-5 !bg-gradient-to-br !from-kc-teal/[0.06] !to-kc-cyan/[0.03] dark:!from-kc-teal/15 dark:!to-kc-cyan/8 !border-kc-teal/[0.12] dark:!border-kc-teal/25">
          <h4 className="text-[15px] font-semibold mb-3">
            In 5 years, your Kind Curve is projected to fund:
          </h4>
          <div className="space-y-2.5">
            {impactGroups.map((g) => (
              <div
                key={g.impact_unit}
                className="flex items-baseline justify-between gap-3"
              >
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  {charityCountLabel(g.charity_count)} · £
                  {Math.round(g.total_donated).toLocaleString()}
                </span>
                <span className="text-sm font-semibold text-kc-teal dark:text-kc-cyan text-right">
                  ~{Math.round(g.total_impact).toLocaleString()} {g.impact_unit}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-3 pt-2 border-t border-kc-teal/10 dark:border-kc-teal/20">
            Grouped by outcome type. Units are not comparable to each other, so
            these are not ranked. Illustrative assumptions, not a guarantee.
          </p>
        </Card>
      )}

      {/* Kind Score teaser */}
      {fiveYearSummary && (
        <Card className="mb-3 !p-5">
          <h4 className="text-kc-teal dark:text-kc-cyan text-[15px] font-semibold mb-1.5">
            Steady money can go further too
          </h4>
          <p className="text-gray-500 dark:text-gray-400 text-[13px] leading-relaxed">
            Charities with steadier income tend to spend less raising it. If
            that&apos;s down to the steadiness, your giving does{" "}
            <span className="text-kc-teal dark:text-kc-cyan font-semibold">
              {fiveYearSummary.kind_score.toFixed(2)}×
            </span>{" "}
            as much by year 5 as the same money given sporadically.
          </p>
          <button
            onClick={() => router.push("/model")}
            className="mt-3 text-[12.5px] text-kc-teal dark:text-kc-cyan underline underline-offset-2"
          >
            See how that number is built
          </button>
        </Card>
      )}

      <Card className="mb-3 !p-5">
        <h4 className="text-kc-teal dark:text-kc-cyan text-[15px] font-semibold mb-1.5">
          If you keep going
        </h4>
        <p className="text-gray-500 dark:text-gray-400 text-[13px] leading-relaxed">
          Your{" "}
          <span className="font-medium text-gray-700 dark:text-gray-200">
            £{monthlyGift}/month
          </span>{" "}
          becomes{" "}
          <span className="font-semibold text-kc-teal dark:text-kc-cyan">
            £{oneYearSummary ? Math.round(oneYearSummary.donated) : monthlyGift * 12}
          </span>{" "}
          in year 1 and{" "}
          <span className="font-semibold text-kc-teal dark:text-kc-cyan">
            £{Math.round(engineResult.total_donated).toLocaleString()}
          </span>{" "}
          over 10 years, if you raise it by{" "}
          {DEFAULT_ENGINE_PARAMS.annual_increase_rate * 100}% each year.
        </p>
      </Card>

      <div className="flex gap-2.5 mt-6 mb-4">
        <TealButton onClick={() => router.push("/commit")}>
          Confirm your Kind Curve
        </TealButton>
      </div>
      <SecondaryButton onClick={() => router.push("/pie")}>
        Adjust my portfolio
      </SecondaryButton>
    </PageShell>
  );
}
