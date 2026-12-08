/**
 * Kind Curve — Foundation edition.
 *
 * A self-contained variant of the demo for a corporate charitable foundation
 * whose community gives monthly (often through payroll) and whose gifts are
 * matched by the company. No payments, no accounts, no backend.
 *
 * Key difference from the main demo: a foundation POOLS gifts and its grant
 * committees decide where money goes. So the cause split here does not direct
 * anyone's money. It records what the giver wants their giving to stand for,
 * and it is the thing they share. The page copy says this plainly.
 *
 * Every number below is either the user's own input or a stated assumption
 * (match ratio, tax rates). Nothing is a measured impact figure.
 */

export interface FoundationTheme {
  id: string;
  label: string;
  color: string;
}

/**
 * The Foundation's published funding themes (2026–28). Financial wellbeing is
 * a restricted fund for that period.
 */
export const FOUNDATION_THEMES: FoundationTheme[] = [
  { id: "cyp", label: "Children & young people", color: "#a855f7" },
  { id: "cancer", label: "Living well with cancer", color: "#fb7185" },
  { id: "mental", label: "Mental health", color: "#4cc9f0" },
  { id: "eol", label: "End of life care", color: "#fbbf24" },
  { id: "finwell", label: "Financial wellbeing", color: "#34d399" },
];

export const DEFAULT_SPLIT: number[] = [20, 20, 20, 20, 20];

/** UK income tax rates for payroll giving relief (England, Wales and NI). */
export const TAX_BANDS = [
  { id: "basic", label: "Basic rate", rate: 0.2 },
  { id: "higher", label: "Higher rate", rate: 0.4 },
  { id: "additional", label: "Additional rate", rate: 0.45 },
] as const;

export type TaxBandId = (typeof TAX_BANDS)[number]["id"];

export const STEP_UPS = [
  { value: 0, label: "Flat" },
  { value: 0.03, label: "+3% a year" },
  { value: 0.05, label: "+5% a year" },
];

export const YEARS = 10;

/**
 * Match ratios: £ matched per £1 given. A new giver's first year is double
 * matched (£2 for every £1), then £1 for £1 after that.
 */
export const MATCH_YEAR1 = 2;
export const MATCH_ONGOING = 1;

// ---------------------------------------------------------------------------
// Pilot configuration — safe to edit by hand. Nothing here is secret, and
// everything has a fallback so the edition still boots with no env vars set.
//
// Each value can also be overridden with a NEXT_PUBLIC_ env var at build time
// (useful on Vercel), but the in-code default is the source of truth.
// ---------------------------------------------------------------------------

/**
 * Where the single "Sign up for payroll giving" button points. Kind Curve
 * never handles sign-up itself — this hands off to the real provider.
 * Placeholder until the real URL is known.
 */
export const SIGNUP_URL =
  process.env.NEXT_PUBLIC_FOUNDATION_SIGNUP_URL || "https://example.com/payroll-giving";

/** Whether the sign-up URL is still the placeholder (used to soften the copy). */
export const SIGNUP_URL_IS_PLACEHOLDER = !process.env.NEXT_PUBLIC_FOUNDATION_SIGNUP_URL;

/**
 * Feature flags for the pilot. Both OFF by default; turn on by setting the
 * matching env var to "1", or by editing the fallback here.
 */
export const FEATURES = {
  /**
   * A live progress bar toward the practice target (figures updated by hand in
   * PRACTICE_PROGRESS below). On for the pilot; set the env var to "0" to hide.
   */
  practiceProgress: process.env.NEXT_PUBLIC_FOUNDATION_SHOW_PROGRESS !== "0",
  /** The Foundation-wide what-if view. Out of pilot scope for now. */
  foundationOverview: (process.env.NEXT_PUBLIC_FOUNDATION_SHOW_OVERVIEW || "") === "1",
};

/**
 * Practice progress, updated BY HAND between pilot check-ins. Only shown when
 * FEATURES.practiceProgress is on. `raised` is money in before any match.
 */
export const PRACTICE_PROGRESS = {
  practiceName: process.env.NEXT_PUBLIC_FOUNDATION_PRACTICE_NAME || "our practice",
  target: Number(process.env.NEXT_PUBLIC_FOUNDATION_TARGET) || 50000,
  raised: Number(process.env.NEXT_PUBLIC_FOUNDATION_RAISED) || 0,
};

// ---------------------------------------------------------------------------
// Split helpers
// ---------------------------------------------------------------------------

/** Clamp to 0..100 in steps of 5 and force the total to 100. */
export function normaliseSplit(split: number[]): number[] {
  const n = FOUNDATION_THEMES.length;
  const clean = Array.from({ length: n }, (_, i) => {
    const v = Number(split[i]);
    if (!Number.isFinite(v)) return 0;
    return Math.max(0, Math.min(100, Math.round(v / 5) * 5));
  });
  const total = clean.reduce((a, b) => a + b, 0);
  if (total === 100) return clean;
  if (total === 0) return [...DEFAULT_SPLIT];
  // Scale to 100, then hand any rounding remainder to the largest slice.
  const scaled = clean.map((v) => Math.round(((v / total) * 100) / 5) * 5);
  const diff = 100 - scaled.reduce((a, b) => a + b, 0);
  const maxIdx = scaled.indexOf(Math.max(...scaled));
  scaled[maxIdx] = Math.max(0, scaled[maxIdx] + diff);
  return scaled;
}

/**
 * Move one slice to a new value and share the rest among the others in
 * proportion to their current sizes, in steps of 5, keeping the total at 100.
 * Uses largest remainders so no slice is short-changed by rounding.
 */
export function rebalance(split: number[], index: number, value: number): number[] {
  const target = Math.max(0, Math.min(100, Math.round(value / 5) * 5));
  const units = (100 - target) / 5; // whole 5% units to hand out
  const others = split.map((v, i) => (i === index ? 0 : Math.max(0, v)));
  const othersTotal = others.reduce((a, b) => a + b, 0);
  const otherIdx = split.map((_, i) => i).filter((i) => i !== index);
  const weights = otherIdx.map((i) => (othersTotal === 0 ? 1 : others[i]));
  const weightTotal = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((w) => (w / weightTotal) * units);
  const floors = exact.map(Math.floor);
  let left = units - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((e, k) => ({ k, r: e - Math.floor(e) }))
    .sort((a, b) => b.r - a.r);
  for (const { k } of order) {
    if (left <= 0) break;
    floors[k] += 1;
    left -= 1;
  }
  const next = [...split];
  next[index] = target;
  otherIdx.forEach((i, k) => {
    next[i] = floors[k] * 5;
  });
  return next;
}

// ---------------------------------------------------------------------------
// Share links: the split and an optional first name. Never the amount.
// ---------------------------------------------------------------------------

export function encodeSplit(split: number[]): string {
  return normaliseSplit(split).join("-");
}

export function decodeSplit(raw: string | null | undefined): number[] | null {
  if (!raw) return null;
  const parts = raw.split("-").map((p) => parseInt(p, 10));
  if (parts.length !== FOUNDATION_THEMES.length || parts.some((p) => !Number.isFinite(p))) {
    return null;
  }
  return normaliseSplit(parts);
}

export function cleanName(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.replace(/[^\p{L}\p{M}' -]/gu, "").trim().slice(0, 24);
}

export function shareUrl(origin: string, split: number[], name: string): string {
  const params = new URLSearchParams({ s: encodeSplit(split) });
  const n = cleanName(name);
  if (n) params.set("n", n);
  return `${origin}/foundation/c?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

export interface GiftInputs {
  monthly: number;        // gross monthly gift
  viaPayroll: boolean;    // deducted before tax
  taxBand: TaxBandId;
  matched: boolean;       // match on
  stepUp: number;         // annual increase in the gift, e.g. 0.03
}

export function taxRate(band: TaxBandId): number {
  return TAX_BANDS.find((b) => b.id === band)?.rate ?? 0.2;
}

/** What a gross monthly gift costs the giver's take-home pay. */
export function monthlyCost(inputs: GiftInputs): number {
  return inputs.viaPayroll ? inputs.monthly * (1 - taxRate(inputs.taxBand)) : inputs.monthly;
}

export interface CurvePoint {
  year: string;
  youCost: number;      // cumulative cost to take-home pay
  youGive: number;      // cumulative gross gift
  withMatch: number;    // cumulative gift + match
}

export function buildCurve(inputs: GiftInputs, years = YEARS): CurvePoint[] {
  const points: CurvePoint[] = [{ year: "Now", youCost: 0, youGive: 0, withMatch: 0 }];
  const rate = inputs.viaPayroll ? taxRate(inputs.taxBand) : 0;
  let cost = 0;
  let give = 0;
  let total = 0;
  for (let y = 1; y <= years; y++) {
    const monthly = inputs.monthly * Math.pow(1 + inputs.stepUp, y - 1);
    const annual = monthly * 12;
    give += annual;
    cost += annual * (1 - rate);
    const match = inputs.matched ? (y === 1 ? MATCH_YEAR1 : MATCH_ONGOING) : 0;
    total += annual * (1 + match);
    points.push({
      year: `Yr ${y}`,
      youCost: Math.round(cost),
      youGive: Math.round(give),
      withMatch: Math.round(total),
    });
  }
  return points;
}

/**
 * Cumulative curve for a whole practice over the years, matching the personal
 * curve's shape so it can reuse FoundationCurveChart. Assumes a steady cohort:
 * everyone is in their first (double-matched) year in year one, then £1 for £1.
 * No step-up (the practice view has no step-up input). `youGive` is cumulative
 * money raised before match; `withMatch` is cumulative reaching the Foundation.
 */
export function buildPracticeCurve(p: PracticeInputs, years = YEARS): CurvePoint[] {
  const givers = Math.round((p.headcount * p.uptakePct) / 100);
  const annualRaised = givers * p.avgMonthly * 12;
  const points: CurvePoint[] = [{ year: "Now", youCost: 0, youGive: 0, withMatch: 0 }];
  let give = 0;
  let total = 0;
  for (let y = 1; y <= years; y++) {
    give += annualRaised;
    const match = p.matched ? (y === 1 ? MATCH_YEAR1 : MATCH_ONGOING) : 0;
    total += annualRaised * (1 + match);
    points.push({
      year: `Yr ${y}`,
      youCost: 0,
      youGive: Math.round(give),
      withMatch: Math.round(total),
    });
  }
  return points;
}

/** Share of a total that sits with each theme, for "what your split says". */
export function splitAmounts(total: number, split: number[]): number[] {
  return split.map((pct) => Math.round((total * pct) / 100));
}

export function gbp(n: number): string {
  return `£${Math.round(n).toLocaleString("en-GB")}`;
}

export function gbp2(n: number): string {
  return `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ---------------------------------------------------------------------------
// Practice view
// ---------------------------------------------------------------------------

export interface PracticeInputs {
  headcount: number;
  uptakePct: number;      // % of people giving monthly
  avgMonthly: number;     // average gross monthly gift
  matched: boolean;
  target: number;         // annual target, money raised before match
}

export interface PracticeResult {
  givers: number;
  raised: number;             // per year, before match
  withMatchYear1: number;     // first year, double matched
  withMatchOngoing: number;   // each year after, matched £1 for £1
  pctOfTarget: number;
  giversNeeded: number;       // at the current average gift
  giftNeeded: number;         // at the current uptake
}

export function practiceResult(p: PracticeInputs): PracticeResult {
  const givers = Math.round((p.headcount * p.uptakePct) / 100);
  const raised = givers * p.avgMonthly * 12;
  const withMatchYear1 = raised * (1 + (p.matched ? MATCH_YEAR1 : 0));
  const withMatchOngoing = raised * (1 + (p.matched ? MATCH_ONGOING : 0));
  const pctOfTarget = p.target > 0 ? (raised / p.target) * 100 : 0;
  const giversNeeded = p.avgMonthly > 0 ? Math.ceil(p.target / (p.avgMonthly * 12)) : 0;
  const giftNeeded = givers > 0 ? p.target / (givers * 12) : 0;
  return { givers, raised, withMatchYear1, withMatchOngoing, pctOfTarget, giversNeeded, giftNeeded };
}

// ---------------------------------------------------------------------------
// Foundation-wide view
// ---------------------------------------------------------------------------

export interface GroupRow {
  id: string;
  name: string;
  people: number;
  uptakePct: number;   // % giving monthly
  avgMonthly: number;  // average gross monthly gift
}

export interface GroupTotals {
  people: number;
  givers: number;
  uptakePct: number;
  raised: number;      // per year, before match
  withMatch: number;   // per year, current givers matched £1 for £1
}

function rowGivers(r: GroupRow, uptakeLift = 0): number {
  const pct = Math.max(0, Math.min(100, r.uptakePct + uptakeLift));
  return (r.people * pct) / 100;
}

/** Totals for today's givers, who are past their first year: £1 for £1. */
export function groupTotals(rows: GroupRow[], matched: boolean): GroupTotals {
  let people = 0;
  let givers = 0;
  let raised = 0;
  for (const r of rows) {
    const g = rowGivers(r);
    people += r.people;
    givers += g;
    raised += g * r.avgMonthly * 12;
  }
  return {
    people,
    givers: Math.round(givers),
    uptakePct: people > 0 ? (givers / people) * 100 : 0,
    raised,
    withMatch: raised * (1 + (matched ? MATCH_ONGOING : 0)),
  };
}

export interface PushResult {
  extraGivers: number;
  extraRaised: number;          // per year, before match
  extraYear1WithMatch: number;  // new givers double matched in their first year
  extraOngoingWithMatch: number;
}

/**
 * What a push adds: uptake up by `uptakeLift` points (capped at 100%) and the
 * average gift up by `giftLift` pounds. New givers are double matched in their
 * first year; a bigger gift from an existing giver is matched £1 for £1.
 */
export function pushResult(
  rows: GroupRow[],
  matched: boolean,
  uptakeLift: number,
  giftLift: number
): PushResult {
  let extraGivers = 0;
  let fromNew = 0;
  let fromLift = 0;
  for (const r of rows) {
    const before = rowGivers(r);
    const after = rowGivers(r, uptakeLift);
    const added = after - before;
    extraGivers += added;
    fromNew += added * Math.max(0, r.avgMonthly + giftLift) * 12;
    fromLift += before * Math.max(0, giftLift) * 12;
  }
  const m1 = matched ? MATCH_YEAR1 : 0;
  const m = matched ? MATCH_ONGOING : 0;
  return {
    extraGivers: Math.round(extraGivers),
    extraRaised: fromNew + fromLift,
    extraYear1WithMatch: fromNew * (1 + m1) + fromLift * (1 + m),
    extraOngoingWithMatch: (fromNew + fromLift) * (1 + m),
  };
}
