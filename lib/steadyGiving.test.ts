import { describe, it, expect } from "vitest";
import {
  buildLedger,
  lastGiftMonth,
  indexToMonth,
  monthToIndex,
  stillGiving,
  givingAgain,
  yearsGivenMonthly,
  yearsGivenOnceAYear,
  averageGiving,
  EVIDENCE,
  peopleAfter,
  type StandingGift,
} from "./steadyGiving";
import { buildCurve } from "./foundation";

const twenty: StandingGift = { firstMonth: "2026-07", monthly: 20, giftDay: 28, matched: true };

describe("months", () => {
  it("converts both ways across a year end", () => {
    expect(indexToMonth(monthToIndex("2026-12") + 1)).toBe("2027-01");
    expect(indexToMonth(monthToIndex("2027-01") - 1)).toBe("2026-12");
  });

  it("counts a month only once its gift has gone", () => {
    expect(lastGiftMonth(new Date(2026, 11, 24), 28)).toBe("2026-11");
    expect(lastGiftMonth(new Date(2026, 11, 28), 28)).toBe("2026-12");
    expect(lastGiftMonth(new Date(2027, 0, 5), 28)).toBe("2026-12");
  });

  it("treats a gift day of 31 as the last day of a short month", () => {
    expect(lastGiftMonth(new Date(2027, 1, 28), 31)).toBe("2027-02");
    expect(lastGiftMonth(new Date(2027, 1, 27), 31)).toBe("2027-01");
  });
});

describe("the ledger", () => {
  it("adds up real months: five gifts of £20, matched two for one", () => {
    const l = buildLedger(twenty, "2026-11");
    expect(l).toHaveLength(5);
    expect(l[4]).toMatchObject({ fromMe: 100, fromMatch: 200, reached: 300 });
  });

  it("drops to one for one from the thirteenth month", () => {
    const l = buildLedger(twenty, "2027-07");
    expect(l[11].match).toBe(40);
    expect(l[12].match).toBe(20);
  });

  it("agrees with the Foundation calculator over ten years", () => {
    const l = buildLedger(twenty, indexToMonth(monthToIndex("2026-07") + 119));
    const c = buildCurve({ monthly: 20, viaPayroll: true, taxBand: "basic", matched: true, stepUp: 0 });
    expect(l[119].fromMe).toBe(c[10].youGive);
    expect(l[119].reached).toBe(c[10].withMatch);
  });

  it("keeps a missed month on the record and doesn't reset anything", () => {
    const l = buildLedger({ ...twenty, missed: ["2026-09"] }, "2026-11");
    expect(l).toHaveLength(5);
    expect(l[2]).toMatchObject({ month: "2026-09", gift: 0, match: 0 });
    expect(l[4].fromMe).toBe(80);
  });

  it("applies a change of amount from its month on", () => {
    const l = buildLedger({ ...twenty, changes: [{ from: "2026-10", monthly: 30 }] }, "2026-11");
    expect(l.map((p) => p.gift)).toEqual([20, 20, 20, 30, 30]);
  });

  it("is empty before the first gift", () => {
    expect(buildLedger(twenty, "2026-06")).toEqual([]);
  });
});

describe("staying (each figure checked against a person-by-person simulation)", () => {
  it("half of payroll givers are still there after five years, a quarter after ten", () => {
    expect(stillGiving(100, 5)).toBeCloseTo(49.0, 1);
    expect(stillGiving(100, 10)).toBeCloseTo(24.0, 1);
  });

  it("two in a hundred once-a-year givers are still giving after five", () => {
    expect(givingAgain(100, 5)).toBeCloseTo(1.5, 1);
  });

  it("works out years of gifts within the horizon", () => {
    expect(yearsGivenMonthly(10)).toBeCloseTo(5.354, 2);
    expect(yearsGivenOnceAYear(10)).toBeCloseTo(1.763, 2);
  });

  it("payroll gives about three times as much over ten years, for the same yearly gift", () => {
    expect(yearsGivenMonthly(10) / yearsGivenOnceAYear(10)).toBeCloseTo(3.04, 2);
  });
});

describe("the consistency page's comparison", () => {
  const years = averageGiving(15, 10);

  it("gives both sides the same yearly amount", () => {
    // Nobody has dropped out of once-a-year giving in its first year.
    expect(years[0].onceAYear).toBe(180);
    // With nobody stopping, a year of monthly giving is the same £180.
    expect(12 * 15 * yearsGivenOnceAYear(1, 1)).toBe(180);
  });

  it("lets once-a-year giving start ahead, then fall behind", () => {
    expect(years[0].monthly).toBeLessThan(years[0].onceAYear);
    expect(years[2].monthly).toBeGreaterThan(years[2].onceAYear);
    expect(years[9].monthly / years[9].onceAYear).toBeCloseTo(1.53, 2);
  });

  it("scales with the gift without changing the ratio", () => {
    const fifty = averageGiving(50, 10);
    expect(fifty[9].monthly / fifty[9].onceAYear).toBeCloseTo(years[9].monthly / years[9].onceAYear, 10);
  });
});

describe("spreading", () => {
  it("holds at exactly one person each, whatever the average stay", () => {
    for (const stay of [2, 7, 15]) expect(peopleAfter(100, 1, 10, stay)).toBeCloseTo(100, 6);
  });

  it("fades below one and compounds above it", () => {
    expect(peopleAfter(100, 0, 10)).toBeCloseTo(24.0, 1);
    expect(peopleAfter(100, 2, 10)).toBeCloseTo(410.3, 0);
  });

  it("with nobody brought in, matches the staying curve", () => {
    expect(peopleAfter(100, 0, 6)).toBeCloseTo(stillGiving(100, 6), 8);
  });
});

describe("the charity result behind the engine's cap", () => {
  it("is what the two costs work out to", () => {
    const { steadiest, unsteadiest, mostItAdds } = EVIDENCE.steadyIncome;
    expect((1 - steadiest) / (1 - unsteadiest) - 1).toBeCloseTo(mostItAdds, 2);
  });
});
