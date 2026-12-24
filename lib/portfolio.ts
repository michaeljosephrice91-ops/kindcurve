/**
 * A giving portfolio: several standing gifts, added up side by side.
 *
 * Only what the person gives is counted. Any match belongs to the charity's
 * own story, so it stays off a portfolio's total.
 */

import { buildLedger, indexToMonth, monthToIndex, type Month, type StandingGift } from "./steadyGiving";

export interface PortfolioPoint {
  month: Month;
  /** Running total for each gift, in the order the gifts were passed in. */
  each: number[];
  total: number;
}

/** The month the first of the gifts starts. */
export function firstMonthOf(gifts: StandingGift[]): Month {
  return indexToMonth(Math.min(...gifts.map((g) => monthToIndex(g.firstMonth))));
}

/** What the gifts come to each month, before any later changes of amount. */
export function monthlyTotal(gifts: StandingGift[]): number {
  return gifts.reduce((sum, g) => sum + g.monthly, 0);
}

/** Every month from the first gift of all, up to and including `through`. */
export function buildPortfolio(gifts: StandingGift[], through: Month): PortfolioPoint[] {
  const start = monthToIndex(firstMonthOf(gifts));
  const end = monthToIndex(through);
  const ledgers = gifts.map((g) => ({ from: monthToIndex(g.firstMonth), points: buildLedger(g, through) }));
  const out: PortfolioPoint[] = [];
  for (let i = start; i <= end; i++) {
    const each = ledgers.map(({ from, points }) => points[i - from]?.fromMe ?? 0);
    out.push({ month: indexToMonth(i), each, total: each.reduce((a, b) => a + b, 0) });
  }
  return out;
}

/**
 * The split drawn as a ring, the way the Kind Curve mark is: each share is an
 * arc with round ends. Round ends add half the stroke at both sides, so each
 * dash is shortened by one stroke width to keep the gaps even.
 */
export function ringArcs(
  amounts: number[],
  { radius, stroke, gap }: { radius: number; stroke: number; gap: number }
): { dash: number; offset: number; middle: number }[] {
  const around = 2 * Math.PI * radius;
  const usable = around - gap * amounts.length;
  const sum = amounts.reduce((a, b) => a + b, 0);
  let cursor = gap / 2;
  return amounts.map((amount) => {
    const visible = (amount / sum) * usable;
    const arc = {
      dash: Math.max(0.01, visible - stroke),
      offset: cursor + stroke / 2,
      /** Where the arc's middle sits, as an angle clockwise from the top. */
      middle: ((cursor + visible / 2) / around) * 360,
    };
    cursor += visible + gap;
    return arc;
  });
}
