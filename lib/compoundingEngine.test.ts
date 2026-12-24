import { describe, it, expect } from "vitest";
import { runEngine, DEFAULT_ENGINE_PARAMS, type EngineParams } from "./compoundingEngine";
import { decompose } from "./modelDecomposition";

const charities = [
  { charity_id: "a", name: "A", allocation_pct: 60, impact_per_pound: 0.5, impact_unit: "x" },
  { charity_id: "b", name: "B", allocation_pct: 40, impact_per_pound: 0.1, impact_unit: "y" },
];
const params = (over: Partial<EngineParams> = {}): EngineParams => ({
  ...DEFAULT_ENGINE_PARAMS,
  monthly_amount: 15,
  ...over,
});

describe("the efficiency effect", () => {
  it("rises 1% a month and stops at the measured cap", () => {
    const { months } = runEngine(params(), charities);
    expect(months[0].stability_multiplier).toBe(1);
    expect(months[6].stability_multiplier).toBeCloseTo(1.06, 10);
    expect(months[12].stability_multiplier).toBeCloseTo(1.12, 10);
    expect(months[119].stability_multiplier).toBeCloseTo(1.12, 10);
  });

  it("never lets the Kind Score past the cap, however long someone gives", () => {
    const { months } = runEngine(params({ duration_months: 600 }), charities);
    for (const m of months) expect(m.kind_score).toBeLessThanOrEqual(1.12);
  });

  it("starts again after a missed month without losing what was given", () => {
    const { months } = runEngine(params({ regularity: 0.8 }), charities);
    const miss = months.findIndex((m) => !m.active);
    expect(miss).toBeGreaterThan(0);
    expect(months[miss].cumulative_donations).toBe(months[miss - 1].cumulative_donations);
    expect(months[miss].streak).toBe(0);
  });
});

describe("the Kind Score compares the same money", () => {
  it("is 1.11 at five years", () => {
    expect(runEngine(params(), charities).yearly_summaries[4].kind_score).toBeCloseTo(1.11, 2);
  });

  it("is exactly 1 with the unproven effects switched off, whatever the yearly rise", () => {
    for (const annual_increase_rate of [0, 0.03, 0.1]) {
      const r = runEngine(params({ annual_increase_rate, stability_bonus_per_month: 0 }), charities);
      expect(r.final_kind_score).toBeCloseTo(1, 10);
    }
  });

  it("isn't changed by Gift Aid, which adds money to both sides", () => {
    const on = runEngine(params({ gift_aid: true }), charities).final_kind_score;
    const off = runEngine(params({ gift_aid: false }), charities).final_kind_score;
    expect(on).toBeCloseTo(off, 10);
  });
});

describe("the model page's breakdown", () => {
  it("adds up to the score the other pages show", () => {
    const d = decompose(15, charities);
    expect(d.layers.reduce((sum, l) => sum + l.contribution, 0)).toBeCloseTo(d.total, 10);
    expect(d.total).toBeCloseTo(runEngine(params(), charities).yearly_summaries[4].kind_score, 10);
  });

  it("counts nothing for the yearly rise or for people brought in", () => {
    const d = decompose(15, charities);
    expect(d.layers.find((l) => l.key === "uplift")?.contribution).toBe(0);
    expect(d.layers.find((l) => l.key === "network")?.contribution).toBe(0);
  });
});
