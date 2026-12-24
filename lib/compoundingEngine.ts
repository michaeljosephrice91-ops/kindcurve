/**
 * Kind Curve Compounding Engine — V1
 *
 * Unified implementation combining:
 * - PDF model: annual increase formula D(y) = 12 × m₀ × (1+g)^y
 * - Spreadsheet engine: stability multiplier, referral multiplier, streak tracking
 * - Per-charity impact-per-£ ratios
 * - IEM (Impact Efficiency Multiplier) as signature metric
 *
 * Architecture: month-by-month simulation, one row per month, up to 120 months (10 years).
 * All parameters explicit and auditable — no black boxes.
 */

import { EVIDENCE } from "./steadyGiving";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CharityImpactProfile {
  charity_id: string;
  name: string;
  allocation_pct: number;
  /** Concrete impact per £1 donated (e.g. 0.5 = 0.5 malaria nets per £1) */
  impact_per_pound: number;
  /** Human-readable impact unit (e.g. "malaria nets", "crisis calls") */
  impact_unit: string;
}

export interface EngineParams {
  /** Base monthly donation in £ */
  monthly_amount: number;
  /** Annual increase rate (e.g. 0.03 = 3% per year). From PDF model. */
  annual_increase_rate: number;
  /** Stability bonus per consecutive month (e.g. 0.01). From spreadsheet. */
  stability_bonus_per_month: number;
  /** The most the stability bonus can ever add (e.g. 0.12 = 12%). */
  stability_cap: number;
  /** Months before referral/network effects kick in */
  referral_lag_months: number;
  /** Referral growth rate per year after lag */
  referral_rate: number;
  /** Network strength multiplier (0–1) */
  network_strength: number;
  /** Whether donor is Gift Aid eligible (25% uplift) */
  gift_aid: boolean;
  /** Regularity index (0–1, where 1 = gives every month) */
  regularity: number;
  /** Number of months to simulate */
  duration_months: number;
}

export interface MonthlySnapshot {
  month: number;
  /** Whether the donor gave this month */
  active: boolean;
  /** Actual donation this month (£) */
  donation: number;
  /** Donation after Gift Aid uplift */
  donation_effective: number;
  /** Consecutive months of giving (resets on miss) */
  streak: number;
  /** Stability multiplier: 1 + (bonus × (streak - 1)), up to 1 + cap */
  stability_multiplier: number;
  /** Referral multiplier: kicks in after lag period */
  referral_multiplier: number;
  /** Total impact this month (across all charities) */
  impact: number;
  /** Cumulative donations to date */
  cumulative_donations: number;
  /** Cumulative impact to date */
  cumulative_impact: number;
  /** Cumulative impact of the SAME MONEY with no stability bonus and no
   *  referral effect. Annual increases are included, because they are more
   *  money rather than money going further. */
  cumulative_baseline_impact: number;
  /** Impact Efficiency Multiplier: cumulative_impact / cumulative_donations */
  iem: number;
  /** Kind Score: cumulative_impact / cumulative_baseline_impact.
   *  Starts at 1.0 and rises — isolates what consistency itself adds to the
   *  same money. Without a referral effect it can't pass 1 + stability_cap.
   *  This is the signature metric, surfaced in the UI (never as "ROI"). */
  kind_score: number;
  /** Per-charity impact breakdown this month */
  charity_impacts: CharityMonthImpact[];
}

export interface CharityMonthImpact {
  charity_id: string;
  name: string;
  donation: number;
  impact: number;
  impact_unit: string;
  cumulative_impact: number;
}

export interface EngineResult {
  months: MonthlySnapshot[];
  /** Summary stats */
  total_donated: number;
  total_donated_effective: number;
  total_impact: number;
  final_iem: number;
  /** Final Kind Score (consistency multiplier over the whole horizon). */
  final_kind_score: number;
  final_streak: number;
  /** Per-charity cumulative totals */
  charity_totals: CharityTotal[];
  /** Year-by-year summaries for chart display */
  yearly_summaries: YearlySummary[];
}

export interface CharityTotal {
  charity_id: string;
  name: string;
  total_donated: number;
  total_impact: number;
  impact_unit: string;
}

export interface YearlySummary {
  year: number;
  donated: number;
  donated_effective: number;
  impact: number;
  iem: number;
  /** Kind Score at the end of this year. */
  kind_score: number;
  streak: number;
}

// ---------------------------------------------------------------------------
// Default parameters
// ---------------------------------------------------------------------------

export const DEFAULT_ENGINE_PARAMS: Omit<EngineParams, "monthly_amount"> = {
  annual_increase_rate: 0.03,
  stability_bonus_per_month: 0.01,
  /**
   * Measured, not assumed: see EVIDENCE.steadyIncome in lib/steadyGiving.ts and
   * research/steady-income. Before the cap this grew for ever, and by year ten
   * claimed each pound did 2.19 times the work of the first.
   */
  stability_cap: EVIDENCE.steadyIncome.mostItAdds,
  referral_lag_months: 12,
  referral_rate: 0.05,
  /**
   * Deliberately zero. This is one giver's score, and nobody has a real
   * referral rate to put here yet. Set above zero only when that data exists.
   * What spreading does across many givers is modelled in lib/steadyGiving.ts.
   */
  network_strength: 0,
  gift_aid: false,
  regularity: 1.0,
  duration_months: 120,
};

/**
 * Fallback impact figure used only if a charity profile arrives without one.
 *
 * Per-charity impact lives in lib/demoData.ts (THEME_IMPACT) — the demo
 * charities are invented, so their impact figures are illustrative and kept
 * there, in the open. The engine itself stays charity-agnostic.
 */
export const DEFAULT_IMPACT_PER_POUND = 0.15;
export const DEFAULT_IMPACT_UNIT = "people supported";

// ---------------------------------------------------------------------------
// Deterministic pseudo-random, for simulating missed months
// ---------------------------------------------------------------------------

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return s / 2147483647;
  };
}

// ---------------------------------------------------------------------------
// Core Engine
// ---------------------------------------------------------------------------

/**
 * Run the Kind Curve compounding engine.
 *
 * Simulates month-by-month giving with three compounding layers:
 * 1. Financial: annual increases on the base amount
 * 2. Impact: stability multiplier from streak consistency
 * 3. Behavioural: referral multiplier after lag period
 */
export function runEngine(
  params: EngineParams,
  charities: CharityImpactProfile[]
): EngineResult {
  const {
    monthly_amount,
    annual_increase_rate,
    stability_bonus_per_month,
    stability_cap,
    referral_lag_months,
    referral_rate,
    network_strength,
    gift_aid,
    regularity,
    duration_months,
  } = params;

  const giftAidMultiplier = gift_aid ? 1.25 : 1.0;

  // Ensure we have impact profiles for all charities
  const enrichedCharities = charities.map((c) => ({
    ...c,
    impact_per_pound: c.impact_per_pound || DEFAULT_IMPACT_PER_POUND,
    impact_unit: c.impact_unit || DEFAULT_IMPACT_UNIT,
  }));

  // Weighted impact-per-£ of the portfolio — used for the same-money baseline.
  const weightedIpp = enrichedCharities.reduce(
    (sum, c) => sum + c.impact_per_pound * (c.allocation_pct / 100),
    0
  );

  // Cumulative per-charity tracking
  const charityCumulative: Record<string, number> = {};
  enrichedCharities.forEach((c) => {
    charityCumulative[c.charity_id || c.name] = 0;
  });

  const months: MonthlySnapshot[] = [];
  let streak = 0;
  let cumulativeDonations = 0;
  let cumulativeImpact = 0;
  let cumulativeBaselineImpact = 0;

  // Deterministic regularity: use a pattern rather than randomness
  // regularity of 0.8 means donor gives 4 out of every 5 months
  const rand = seededRandom(42);

  for (let m = 1; m <= duration_months; m++) {
    // Determine if donor gives this month based on regularity
    const active = regularity >= 1.0 ? true : rand() < regularity;

    if (!active) {
      streak = 0;
      months.push({
        month: m,
        active: false,
        donation: 0,
        donation_effective: 0,
        streak: 0,
        stability_multiplier: 1,
        referral_multiplier: 1,
        impact: 0,
        cumulative_donations: cumulativeDonations,
        cumulative_impact: cumulativeImpact,
        cumulative_baseline_impact: cumulativeBaselineImpact,
        iem: cumulativeDonations > 0 ? cumulativeImpact / cumulativeDonations : 0,
        kind_score:
          cumulativeBaselineImpact > 0
            ? cumulativeImpact / cumulativeBaselineImpact
            : 1,
        charity_impacts: enrichedCharities.map((c) => ({
          charity_id: c.charity_id || c.name,
          name: c.name,
          donation: 0,
          impact: 0,
          impact_unit: c.impact_unit,
          cumulative_impact: charityCumulative[c.charity_id || c.name],
        })),
      });
      continue;
    }

    streak += 1;

    // Financial compounding: annual increase
    // D(y) = m₀ × (1+g)^floor((m-1)/12)
    const yearIndex = Math.floor((m - 1) / 12);
    const donation = monthly_amount * Math.pow(1 + annual_increase_rate, yearIndex);
    const donationEffective = donation * giftAidMultiplier;

    // Stability multiplier: rewards consecutive giving, up to the measured cap
    const stabilityMultiplier =
      1 + Math.min(stability_cap, stability_bonus_per_month * Math.max(0, streak - 1));

    // Referral multiplier: behavioural compounding after lag
    const monthsPastLag = Math.max(0, m - referral_lag_months);
    const referralMultiplier =
      1 + network_strength * (monthsPastLag / 12) * referral_rate;

    // Calculate per-charity impact
    let monthImpact = 0;
    const charityImpacts: CharityMonthImpact[] = enrichedCharities.map((c) => {
      const charityDonation = donationEffective * (c.allocation_pct / 100);
      const baseImpact = charityDonation * c.impact_per_pound;
      const compoundedImpact = baseImpact * stabilityMultiplier * referralMultiplier;

      const key = c.charity_id || c.name;
      charityCumulative[key] += compoundedImpact;
      monthImpact += compoundedImpact;

      return {
        charity_id: key,
        name: c.name,
        donation: charityDonation,
        impact: compoundedImpact,
        impact_unit: c.impact_unit,
        cumulative_impact: charityCumulative[key],
      };
    });

    cumulativeDonations += donationEffective;
    cumulativeImpact += monthImpact;
    cumulativeBaselineImpact += donationEffective * weightedIpp;

    months.push({
      month: m,
      active: true,
      donation,
      donation_effective: donationEffective,
      streak,
      stability_multiplier: stabilityMultiplier,
      referral_multiplier: referralMultiplier,
      impact: monthImpact,
      cumulative_donations: cumulativeDonations,
      cumulative_impact: cumulativeImpact,
      cumulative_baseline_impact: cumulativeBaselineImpact,
      iem: cumulativeDonations > 0 ? cumulativeImpact / cumulativeDonations : 0,
      kind_score:
        cumulativeBaselineImpact > 0
          ? cumulativeImpact / cumulativeBaselineImpact
          : 1,
      charity_impacts: charityImpacts,
    });
  }

  // Build charity totals
  const charityTotals: CharityTotal[] = enrichedCharities.map((c) => {
    const key = c.charity_id || c.name;
    const totalDonated = months.reduce(
      (sum, m) => sum + (m.charity_impacts.find((ci) => ci.charity_id === key)?.donation || 0),
      0
    );
    return {
      charity_id: key,
      name: c.name,
      total_donated: totalDonated,
      total_impact: charityCumulative[key],
      impact_unit: c.impact_unit,
    };
  });

  // Build yearly summaries
  const yearly: YearlySummary[] = [];
  for (let y = 0; y < Math.ceil(duration_months / 12); y++) {
    const yearMonths = months.filter(
      (m) => m.month > y * 12 && m.month <= (y + 1) * 12
    );
    const lastMonth = yearMonths[yearMonths.length - 1];
    yearly.push({
      year: y + 1,
      donated: yearMonths.reduce((s, m) => s + m.donation, 0),
      donated_effective: yearMonths.reduce((s, m) => s + m.donation_effective, 0),
      impact: yearMonths.reduce((s, m) => s + m.impact, 0),
      iem: lastMonth?.iem || 0,
      kind_score: lastMonth?.kind_score || 1,
      streak: lastMonth?.streak || 0,
    });
  }

  const lastMonth = months[months.length - 1];

  return {
    months,
    total_donated: months.reduce((s, m) => s + m.donation, 0),
    total_donated_effective: cumulativeDonations,
    total_impact: cumulativeImpact,
    final_iem: lastMonth?.iem || 0,
    final_kind_score: lastMonth?.kind_score || 1,
    final_streak: lastMonth?.streak || 0,
    charity_totals: charityTotals,
    yearly_summaries: yearly,
  };
}
