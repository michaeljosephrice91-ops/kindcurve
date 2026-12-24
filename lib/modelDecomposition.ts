import {
  runEngine,
  DEFAULT_ENGINE_PARAMS,
  type EngineParams,
  type CharityImpactProfile,
} from "./compoundingEngine";

/**
 * Decomposes the Kind Score into the layers that produce it.
 *
 * The engine multiplies three effects together, which makes the headline
 * number impossible to interrogate: you cannot tell which part is arithmetic
 * and which part is conjecture. This runs the same engine four times, adding
 * one layer at a time, so each layer's contribution is the difference it
 * makes rather than an assertion about it.
 *
 * That distinction is the point. An annual uplift is a decision the donor
 * makes, and it is more money rather than money going further, so it adds
 * nothing here. The efficiency effect has been measured as a pattern but not
 * shown to be a cause. The network effect isn't counted. A reader is entitled
 * to see which is which before being asked to believe a total.
 */

export type Provenance = "arithmetic" | "donor" | "measured" | "declined";

export interface Layer {
  key: string;
  label: string;
  /** One line on what the layer claims. */
  claim: string;
  /** How much of the final score this layer is responsible for. */
  contribution: number;
  provenance: Provenance;
  /** What would have to be true for this layer to hold. */
  test: string;
}

export interface Decomposition {
  /** Kind Score with every layer on — the headline figure. */
  total: number;
  layers: Layer[];
  /** Total given over the horizon, in £. */
  totalGiven: number;
}

export const PROVENANCE_LABEL: Record<Provenance, string> = {
  arithmetic: "Arithmetic",
  donor: "Set by the donor",
  measured: "Measured as a pattern, not proven as a cause",
  declined: "Available, not claimed",
};

export const PROVENANCE_NOTE: Record<Provenance, string> = {
  arithmetic: "Nothing to prove.",
  donor: "A decision the donor makes, not a claim about the world.",
  measured:
    "Charities with steadier income do spend less raising it. Whether steadiness is the reason is still open.",
  declined:
    "Modelled but set to zero. Plausible is not the same as shown, so it is not counted.",
};

function scoreAt(
  params: EngineParams,
  charities: CharityImpactProfile[],
  months: number
): number {
  const result = runEngine({ ...params, duration_months: months }, charities);
  const snap = result.months[Math.min(months, result.months.length) - 1];
  return snap?.kind_score ?? 1;
}

export function decompose(
  monthlyAmount: number,
  charities: CharityImpactProfile[],
  overrides: Partial<EngineParams> = {},
  months = 60
): Decomposition {
  const base: EngineParams = {
    ...DEFAULT_ENGINE_PARAMS,
    ...overrides,
    monthly_amount: monthlyAmount,
    duration_months: months,
  };

  // Each rung adds one layer to the one below it.
  const flat = { ...base, annual_increase_rate: 0, stability_bonus_per_month: 0, network_strength: 0 };
  const withUplift = { ...flat, annual_increase_rate: base.annual_increase_rate };
  const withStability = { ...withUplift, stability_bonus_per_month: base.stability_bonus_per_month };
  const withNetwork = { ...withStability, network_strength: base.network_strength };

  const sFlat = scoreAt(flat, charities, months);
  const sUplift = scoreAt(withUplift, charities, months);
  const sStability = scoreAt(withStability, charities, months);
  const sNetwork = scoreAt(withNetwork, charities, months);
  // Rounding noise would otherwise show as "-0.000".
  const step = (after: number, before: number) =>
    Math.abs(after - before) < 1e-9 ? 0 : after - before;

  const full = runEngine(withNetwork, charities);

  return {
    total: sNetwork,
    totalGiven: full.total_donated,
    layers: [
      {
        key: "base",
        label: "The money itself",
        claim: "A pound is a pound, however it's given.",
        contribution: sFlat,
        provenance: "arithmetic",
        test: "",
      },
      {
        key: "uplift",
        label: "Annual uplift",
        claim: "The donor raises their gift a little each year. That's more money, not money going further, so it isn't part of the score.",
        contribution: step(sUplift, sFlat),
        provenance: "donor",
        test: "Requires donors to actually accept the increase rather than cancel. Measurable from day one.",
      },
      {
        key: "stability",
        label: "Charity efficiency",
        claim: "Predictable income costs a charity less to raise, so more of each pound gets through.",
        contribution: step(sStability, sUplift),
        provenance: "measured",
        test: "To show cause, the same charities' costs before and after their income gets steadier.",
      },
      {
        key: "network",
        label: "Network effect",
        claim: "Long-term donors bring other donors in. Kind Curve does not count this.",
        contribution: step(sNetwork, sStability),
        provenance: "declined",
        test: "Would need a live referral rate from real donors, which cannot exist before launch. Left at zero rather than assumed.",
      },
    ],
  };
}
