import type { StandingGift } from "./steadyGiving";

/**
 * Michael's own Kind Curve. This file IS the page at /michael: change a value
 * here and the page changes with it. Between edits the page keeps itself up to
 * date, because every total is worked out from the first month to today.
 *
 * A month counts on its last day, by when every gift in it has gone, whatever
 * day each one leaves.
 *
 * To record what really happens, each gift can also take:
 *   changes: [{ from: "2028-01", monthly: 25 }]   a new amount from that month
 *   missed: ["2027-08"]                           a month with no gift
 */
export interface MyCharity {
  name: string;
  /** What it is, in a few words. */
  about: string;
  /** Its share of the ring, and of every bar. */
  colour: string;
  gift: StandingGift;
}

export interface MyKindCurve {
  name: string;
  /** In /public. Sits in the middle of the ring. */
  photo?: string;
  charities: MyCharity[];
}

const monthly = (amount: number): StandingGift => ({
  firstMonth: "2027-01",
  monthly: amount,
  giftDay: 31,
  matched: false,
});

// Colours are the site's green, cream and coral, stepped so that all three stay
// apart on the dark teal for colour-blind readers too.
export const MY_KIND_CURVE: MyKindCurve = {
  name: "Michael",
  photo: "/michael.jpg",
  charities: [
    {
      name: "St George's Lupset",
      about: "Community centre in Lupset, Wakefield",
      colour: "#5FC9A0",
      gift: monthly(20),
    },
    {
      name: "The Foundation",
      about: "My work's foundation, which funds small and medium charities",
      colour: "#FFF9EB",
      gift: monthly(20),
    },
    {
      name: "Dogs Trust",
      about: "Looks after and rehomes dogs across the UK",
      colour: "#DB5F4E",
      gift: monthly(10),
    },
  ],
};
