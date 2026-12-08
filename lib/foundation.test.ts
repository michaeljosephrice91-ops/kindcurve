import { describe, it, expect } from "vitest";
import {
  taxRate,
  monthlyCost,
  buildCurve,
  buildPracticeCurve,
  normaliseSplit,
  rebalance,
  encodeSplit,
  decodeSplit,
  cleanName,
  shareUrl,
  practiceResult,
  FOUNDATION_THEMES,
  MATCH_YEAR1,
  MATCH_ONGOING,
  type GiftInputs,
  type PracticeInputs,
} from "./foundation";

const basic20: GiftInputs = {
  monthly: 20,
  viaPayroll: true,
  taxBand: "basic",
  matched: true,
  stepUp: 0,
};

describe("tax relief and monthly cost", () => {
  it("has the configured UK rates", () => {
    expect(taxRate("basic")).toBe(0.2);
    expect(taxRate("higher")).toBe(0.4);
    expect(taxRate("additional")).toBe(0.45);
  });

  it("payroll giving comes from gross pay: cost = gift x (1 - marginal rate), no NI", () => {
    expect(monthlyCost({ ...basic20 })).toBe(16); // 20 x 0.8
    expect(monthlyCost({ ...basic20, taxBand: "higher" })).toBe(12); // 20 x 0.6
    expect(monthlyCost({ ...basic20, taxBand: "additional" })).toBe(11); // 20 x 0.55
  });

  it("costs the full amount when not given through payroll", () => {
    expect(monthlyCost({ ...basic20, viaPayroll: false })).toBe(20);
  });
});

describe("worked example: £20/month at basic rate, matched", () => {
  const curve = buildCurve(basic20);

  it("costs £16/month", () => {
    expect(monthlyCost(basic20)).toBe(16);
  });

  it("year one: £240 given + £480 match = £720 to the Foundation", () => {
    expect(curve[1].youGive).toBe(240);
    expect(curve[1].withMatch).toBe(720);
    expect(curve[1].youCost).toBe(192); // annual cost = 240 x 0.8
  });

  it("each later year: £240 given + £240 match = £480", () => {
    const give = curve[2].youGive - curve[1].youGive;
    const reach = curve[2].withMatch - curve[1].withMatch;
    expect(give).toBe(240);
    expect(reach).toBe(480);
  });

  it("starts from zero at 'Now'", () => {
    expect(curve[0]).toMatchObject({ youCost: 0, youGive: 0, withMatch: 0 });
  });
});

describe("match ratios are first-year double, then 1:1", () => {
  it("uses the configured ratios", () => {
    expect(MATCH_YEAR1).toBe(2);
    expect(MATCH_ONGOING).toBe(1);
  });

  it("without matching, what reaches the Foundation equals what is given", () => {
    const curve = buildCurve({ ...basic20, matched: false });
    expect(curve[1].withMatch).toBe(curve[1].youGive);
    expect(curve[5].withMatch).toBe(curve[5].youGive);
  });
});

describe("annual step-up compounds the gift", () => {
  it("+3% a year raises each year's gift", () => {
    const flat = buildCurve({ ...basic20, monthly: 10, stepUp: 0 });
    const grown = buildCurve({ ...basic20, monthly: 10, stepUp: 0.03 });
    expect(flat[1].youGive).toBe(120);
    expect(grown[1].youGive).toBe(120); // year one unchanged
    // year two: 10 x 1.03 x 12 = 123.6 on top of 120 -> 244 cumulative
    expect(grown[2].youGive).toBe(244);
    expect(grown[2].youGive).toBeGreaterThan(flat[2].youGive);
  });
});

describe("split normalisation and rebalancing", () => {
  it("keeps a valid even split", () => {
    expect(normaliseSplit([20, 20, 20, 20, 20])).toEqual([20, 20, 20, 20, 20]);
  });

  it("always totals 100 and uses steps of 5", () => {
    for (const input of [
      [10, 10, 10, 10, 10],
      [33, 33, 34, 0, 0],
      [7, 3, 11, 50, 2],
    ]) {
      const out = normaliseSplit(input);
      expect(out.reduce((a, b) => a + b, 0)).toBe(100);
      expect(out.every((v) => v % 5 === 0)).toBe(true);
    }
  });

  it("falls back to an even split for empty or invalid input", () => {
    expect(normaliseSplit([0, 0, 0, 0, 0]).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("rebalance keeps the total at 100 when one slice moves", () => {
    const out = rebalance([20, 20, 20, 20, 20], 0, 60);
    expect(out[0]).toBe(60);
    expect(out.reduce((a, b) => a + b, 0)).toBe(100);
    expect(out.every((v) => v % 5 === 0)).toBe(true);
  });
});

describe("share links carry the split but never the amount", () => {
  it("round-trips a split", () => {
    const split = [40, 20, 20, 10, 10];
    expect(decodeSplit(encodeSplit(split))).toEqual(normaliseSplit(split));
  });

  it("rejects malformed splits", () => {
    expect(decodeSplit("")).toBeNull();
    expect(decodeSplit("20-20-20")).toBeNull(); // wrong length
    expect(decodeSplit(null)).toBeNull();
  });

  it("cleans names and caps length", () => {
    expect(cleanName("  Níamh 123!! ")).toBe("Níamh");
    expect(cleanName("x".repeat(50)).length).toBe(24);
  });

  it("builds a /foundation/c link with split and optional name, and no amount", () => {
    const url = shareUrl("https://kindcurve.co.uk", [40, 20, 20, 10, 10], "Sam");
    expect(url.startsWith("https://kindcurve.co.uk/foundation/c?")).toBe(true);
    expect(url).toContain("s=40-20-20-10-10");
    expect(url).toContain("n=Sam");
    // The amount is never encoded in a share link.
    expect(url).not.toContain("monthly");
    expect(url).not.toMatch(/amount|gift=/i);
  });

  it("omits the name param when none is given", () => {
    const url = shareUrl("https://kindcurve.co.uk", [20, 20, 20, 20, 20], "");
    expect(url).not.toContain("n=");
  });

  it("there are five themes, matching the split length", () => {
    expect(FOUNDATION_THEMES).toHaveLength(5);
    expect(encodeSplit([20, 20, 20, 20, 20]).split("-")).toHaveLength(5);
  });
});

describe("practice totals", () => {
  it("computes givers, amount raised and matched totals", () => {
    const r = practiceResult({
      headcount: 66,
      uptakePct: 50,
      avgMonthly: 10,
      matched: true,
      target: 50000,
    });
    expect(r.givers).toBe(33); // 66 x 50%
    expect(r.raised).toBe(33 * 10 * 12); // 3960
    expect(r.withMatchYear1).toBe(3960 * (1 + MATCH_YEAR1)); // 11880
    expect(r.withMatchOngoing).toBe(3960 * (1 + MATCH_ONGOING)); // 7920
  });

  it("builds a cumulative multi-year curve with year-one double match", () => {
    const p: PracticeInputs = {
      headcount: 66,
      uptakePct: 50,
      avgMonthly: 10,
      matched: true,
      target: 50000,
    };
    const curve = buildPracticeCurve(p);
    // annual raised = 33 givers x £10 x 12 = £3,960
    expect(curve[0]).toMatchObject({ youGive: 0, withMatch: 0 });
    expect(curve[1]).toMatchObject({ youGive: 3960, withMatch: 3960 * 3 }); // yr1 double
    expect(curve[2]).toMatchObject({ youGive: 7920, withMatch: 11880 + 7920 }); // +£1:£1
    expect(curve[curve.length - 1].youGive).toBe(3960 * 10); // 10 years cumulative
  });

  it("practice curve without matching equals what's raised", () => {
    const p: PracticeInputs = {
      headcount: 66,
      uptakePct: 50,
      avgMonthly: 10,
      matched: false,
      target: 50000,
    };
    const curve = buildPracticeCurve(p);
    for (const pt of curve) expect(pt.withMatch).toBe(pt.youGive);
  });

  it("reports what's needed to hit a target", () => {
    const r = practiceResult({
      headcount: 66,
      uptakePct: 50,
      avgMonthly: 10,
      matched: true,
      target: 50000,
    });
    // 50000 / (10 x 12) = 416.67 -> 417 givers needed at this average gift
    expect(r.giversNeeded).toBe(417);
    expect(r.giftNeeded).toBeCloseTo(50000 / (33 * 12), 2);
  });
});
