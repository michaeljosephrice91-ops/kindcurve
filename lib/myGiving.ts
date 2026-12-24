import type { StandingGift } from "./steadyGiving";

/**
 * Michael's own giving. This file IS the live page: change a value here and
 * /michael changes with it. Between edits the page keeps itself up to date,
 * because every total is worked out from the first month to today's date.
 *
 * Kept off the page on purpose: tax band and take-home cost.
 */
export interface LiveGiving {
  name: string;
  to: string;
  gift: StandingGift;
  /** People who have told him they started because of his. Updated by hand. */
  broughtIn: number;
  /** Optional photo in /public, e.g. "/michael.jpg". */
  photo?: string;
}

export const MY_GIVING: LiveGiving = {
  name: "Michael",
  to: "the Foundation",
  gift: {
    firstMonth: "2026-12",
    monthly: 20,
    giftDay: 28, // assumed: change it if the gift leaves on another day
    matched: true,
  },
  broughtIn: 0,
  photo: "/michael.jpg",
};
