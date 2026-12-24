import type { StandingGift } from "./steadyGiving";

/**
 * Michael's own gift to the Foundation. This file IS the page at
 * /foundation/michael: change a value here and the page changes with it.
 *
 * A month counts on its last day, by when the gift has gone, whatever day of
 * the month it leaves.
 *
 * Kept off the page on purpose: tax band and take-home cost.
 */
export interface FoundationGift {
  /** First name, carried into the calculator so people can start from his. */
  name: string;
  gift: StandingGift;
  /** People who have told him they started because of his. Updated by hand. */
  broughtIn: number;
  /**
   * A logo in /public, e.g. "/foundation-logo.svg", once there's an official
   * file and permission to use it. Until then the page shows an empty slot.
   */
  logo?: { src: string; alt: string };
}

export const MY_FOUNDATION_GIFT: FoundationGift = {
  name: "Michael",
  gift: { firstMonth: "2026-12", monthly: 20, giftDay: 31, matched: true },
  broughtIn: 0,
};
