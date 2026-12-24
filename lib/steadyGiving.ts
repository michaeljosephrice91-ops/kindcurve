/**
 * Steady giving: the maths behind a live Kind Curve.
 *
 *   what reaches the cause = the gift x the match x how long people stay
 *                            x how many people each giver brings in
 *
 * The four parts are kept apart on purpose, because they are different kinds
 * of claim:
 *
 *   gift      a fact. Whatever the ledger says was given.
 *   match     a rule. Set by the Foundation, and it can change.
 *   staying   evidence. Published averages, listed in EVIDENCE below.
 *   spreading unknown. Nobody has measured it here, so it is always an input
 *             and never a default that flatters the total.
 *
 * Steady money may also go a little further, because it can cost a charity
 * less to raise. That is measured in EVIDENCE.steadyIncome as a pattern, not a
 * proven cause. It is small next to staying and spreading, and the live page
 * doesn't use it. The engine in lib/compoundingEngine.ts does, capped.
 */

import { MATCH_YEAR1, MATCH_ONGOING } from "./foundation";

// ---------------------------------------------------------------------------
// Evidence
// ---------------------------------------------------------------------------

export const EVIDENCE = {
  /** Average years someone keeps giving through payroll. */
  payrollYears: {
    value: 7,
    source: "Behavioural Insights Team, Applying behavioural insights to charitable giving",
    url: "https://assets.publishing.service.gov.uk/media/5a7516a1ed915d6faf2b228b/BIT_Charitable_Giving_Paper.pdf",
    caveat: "The paper gives no source or method for the figure.",
  },
  /**
   * Share of charity direct debits cancelled in a month. A typical UK month
   * runs at 2% to 3%, so this is the end that is hardest on monthly giving.
   */
  directDebitStop: {
    value: 0.03,
    source: "Rapidata (The Access Group), UK charity direct debit benchmark, 2019",
    url: "https://www.theaccessgroup.com/en-gb/blog/gdpr-impact-on-regular-giving-revealed-in-latest-rapidata-tracking-report/",
    caveat: "A benchmark for charities to stay under, not an average.",
  },
  /** Share of a charity's donors who give again the next year. */
  givesAgainNextYear: {
    value: 0.433,
    source: "Fundraising Effectiveness Project, full year 2025: 7.8 million donors to 15,102 organisations",
    url: "https://publications.fepreports.org/archive/2025-q4/retention-time-series/",
    caveat:
      "US figures. They cover all donors, monthly ones included, so they are kind to one-off giving: first-time donors come back far less often.",
  },
  /**
   * Cost of raising £1 of donations, for the steadiest and unsteadiest tenth of
   * 1,477 charities in England and Wales, allowing for size, growth, legacies
   * and trading. Method, results and limits: research/steady-income.
   */
  steadyIncome: {
    steadiest: 0.143,
    unsteadiest: 0.233,
    charities: 1477,
    /** (1 - 0.143) / (1 - 0.233) = 1.12, so 12% more of each pound gets through. */
    mostItAdds: 0.12,
    source:
      "Our analysis of McDonnell et al. (2026), Charity Financial Records, UK Third and Civil Society Sector Database, CC BY 4.0",
    url: "https://uk-third-sector-database.github.io/data/",
    caveat: "A pattern, not a proven cause. It measures how steady donations are, not how many donors give monthly.",
  },
} as const;

/** Chance of stopping in any one month, for a given average stay in years. */
export function monthlyStopChance(averageYears: number): number {
  return averageYears > 0 ? 1 - Math.exp(-1 / (12 * averageYears)) : 1;
}

// ---------------------------------------------------------------------------
// The ledger: one person's real gifts, month by month
// ---------------------------------------------------------------------------

/** A calendar month, "YYYY-MM". */
export type Month = string;

export interface StandingGift {
  /** Month of the first gift. */
  firstMonth: Month;
  /** Monthly gift in pounds, before any match. */
  monthly: number;
  /** Day of the month the gift leaves. The month counts from that day on. */
  giftDay: number;
  matched: boolean;
  /** Later changes to the amount, each from a given month. */
  changes?: { from: Month; monthly: number }[];
  /** Months with no gift. They stay on the record rather than being hidden. */
  missed?: Month[];
}

export interface LedgerPoint {
  month: Month;
  /** Given by the person this month. */
  gift: number;
  /** Added by the match this month. */
  match: number;
  /** Running totals. */
  fromMe: number;
  fromMatch: number;
  reached: number;
}

export function monthToIndex(m: Month): number {
  const [y, mo] = m.split("-").map(Number);
  return y * 12 + (mo - 1);
}

export function indexToMonth(i: number): Month {
  const y = Math.floor(i / 12);
  return `${y}-${String(i - y * 12 + 1).padStart(2, "0")}`;
}

/** The last month whose gift has already gone, on the given date. */
export function lastGiftMonth(today: Date, giftDay: number): Month {
  const i = today.getFullYear() * 12 + today.getMonth();
  // Short months pay on their last day if giftDay is later than that.
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  return indexToMonth(today.getDate() >= Math.min(giftDay, lastDay) ? i : i - 1);
}

function amountIn(g: StandingGift, index: number): number {
  if (g.missed?.includes(indexToMonth(index))) return 0;
  let amount = g.monthly;
  const changes = [...(g.changes ?? [])].sort((a, b) => monthToIndex(a.from) - monthToIndex(b.from));
  for (const c of changes) if (monthToIndex(c.from) <= index) amount = c.monthly;
  return amount;
}

/** Every month from the first gift up to and including `through`. */
export function buildLedger(g: StandingGift, through: Month): LedgerPoint[] {
  const start = monthToIndex(g.firstMonth);
  const end = monthToIndex(through);
  const points: LedgerPoint[] = [];
  let fromMe = 0;
  let fromMatch = 0;
  for (let i = start; i <= end; i++) {
    const gift = amountIn(g, i);
    // The first twelve months are matched at the higher rate.
    const ratio = g.matched ? (i - start < 12 ? MATCH_YEAR1 : MATCH_ONGOING) : 0;
    const match = gift * ratio;
    fromMe += gift;
    fromMatch += match;
    points.push({ month: indexToMonth(i), gift, match, fromMe, fromMatch, reached: fromMe + fromMatch });
  }
  return points;
}

// ---------------------------------------------------------------------------
// Staying
// ---------------------------------------------------------------------------

/** Of `start` people giving through payroll, how many still are after `years`. */
export function stillGiving(start: number, years: number, averageYears: number = EVIDENCE.payrollYears.value): number {
  return start * Math.pow(1 - monthlyStopChance(averageYears), 12 * years);
}

/** Of `start` people who gave once, how many give again in each later year. */
export function givingAgain(start: number, year: number, returnRate: number = EVIDENCE.givesAgainNextYear.value): number {
  return start * Math.pow(returnRate, Math.floor(year));
}

/** Years' worth of gifts made within the horizon, if a share stops each month. */
function yearsGiven(horizon: number, monthlyStop: number): number {
  return (1 - Math.pow(1 - monthlyStop, 12 * horizon)) / monthlyStop / 12;
}

/** Years' worth of gifts the average payroll giver makes within the horizon. */
export function yearsGivenMonthly(horizon: number, averageYears: number = EVIDENCE.payrollYears.value): number {
  return yearsGiven(horizon, monthlyStopChance(averageYears));
}

/** Years' worth of gifts the average direct debit giver makes within the horizon. */
export function yearsGivenByDirectDebit(horizon: number): number {
  return yearsGiven(horizon, EVIDENCE.directDebitStop.value);
}

/** Years' worth of gifts the average once-a-year giver makes within the horizon. */
export function yearsGivenOnceAYear(horizon: number, returnRate: number = EVIDENCE.givesAgainNextYear.value): number {
  return returnRate >= 1 ? horizon : (1 - Math.pow(returnRate, horizon)) / (1 - returnRate);
}

/**
 * What the average giver has given by the end of each year, for the same
 * yearly amount: once by direct debit, once in a single gift each year.
 */
export function averageGiving(monthlyGift: number, years: number): { year: number; monthly: number; onceAYear: number }[] {
  return Array.from({ length: years }, (_, i) => ({
    year: i + 1,
    monthly: 12 * monthlyGift * yearsGivenByDirectDebit(i + 1),
    onceAYear: 12 * monthlyGift * yearsGivenOnceAYear(i + 1),
  }));
}

// ---------------------------------------------------------------------------
// Spreading
// ---------------------------------------------------------------------------

/**
 * People giving after `years`, when each giver brings in `broughtIn` others
 * over the whole time they give.
 *
 *   below 1  it fades
 *   at 1     it holds, whatever the average stay
 *   above 1  it compounds
 *
 * This is the only part of the model that truly compounds. It assumes there is
 * always someone new to ask, which is fair for a region. In a single office it
 * would level off.
 */
export function peopleAfter(
  start: number,
  broughtIn: number,
  years: number,
  averageYears: number = EVIDENCE.payrollYears.value
): number {
  const q = monthlyStopChance(averageYears);
  return start * Math.pow(1 + q * (broughtIn - 1), 12 * years);
}
