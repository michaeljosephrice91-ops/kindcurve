import { describe, it, expect } from "vitest";
import { buildPortfolio, firstMonthOf, monthlyTotal, ringArcs } from "./portfolio";
import { MY_KIND_CURVE } from "./myGiving";
import type { StandingGift } from "./steadyGiving";

const gift = (monthly: number, firstMonth = "2027-01", more: Partial<StandingGift> = {}): StandingGift => ({
  firstMonth, monthly, giftDay: 31, matched: false, ...more,
});

describe("a portfolio", () => {
  it("adds the gifts up side by side", () => {
    const p = buildPortfolio([gift(20), gift(20), gift(10)], "2027-12");
    expect(p).toHaveLength(12);
    expect(p[11]).toEqual({ month: "2027-12", each: [240, 240, 120], total: 600 });
  });

  it("starts with the earliest gift and lets the others join later", () => {
    const gifts = [gift(20, "2026-12"), gift(10, "2027-02")];
    expect(firstMonthOf(gifts)).toBe("2026-12");
    const p = buildPortfolio(gifts, "2027-02");
    expect(p.map((x) => x.each)).toEqual([[20, 0], [40, 0], [60, 10]]);
  });

  it("counts what the person gives, not any match on top", () => {
    expect(buildPortfolio([gift(20, "2027-01", { matched: true })], "2027-01")[0].total).toBe(20);
  });

  it("keeps a missed month and a change of amount on the record", () => {
    const p = buildPortfolio(
      [gift(20, "2027-01", { missed: ["2027-02"], changes: [{ from: "2027-04", monthly: 30 }] })],
      "2027-04"
    );
    expect(p.map((x) => x.total)).toEqual([20, 20, 40, 70]);
  });

  it("is empty before the first gift", () => {
    expect(buildPortfolio([gift(20)], "2026-12")).toEqual([]);
  });
});

describe("the ring", () => {
  it("shares the circle out by amount, with even gaps", () => {
    const box = { radius: 42, stroke: 13, gap: 3 };
    const arcs = ringArcs([20, 20, 10], box);
    const visible = arcs.map((a) => a.dash + box.stroke);
    expect(visible[0]).toBeCloseTo(visible[1]);
    expect(visible[0]).toBeCloseTo(2 * visible[2]);
    expect(visible.reduce((a, b) => a + b, 0) + 3 * box.gap).toBeCloseTo(2 * Math.PI * box.radius);
  });
});

describe("Michael's Kind Curve", () => {
  const gifts = MY_KIND_CURVE.charities.map((c) => c.gift);
  it("is £50 a month: £20, £20 and £10", () => {
    expect(gifts.map((g) => g.monthly)).toEqual([20, 20, 10]);
    expect(monthlyTotal(gifts)).toBe(50);
  });
});
