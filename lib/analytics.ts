"use client";

/**
 * Pilot analytics — counts only.
 *
 * Wraps Vercel Web Analytics `track()`. We record four things and nothing
 * else: a page view (automatic, via the <Analytics/> component in the
 * Foundation layout), and the three actions below. No names, no amounts, no
 * cookies, no IP addresses, no identifiers — just tallies. The live pages add one
 * each: how many people went on from them to start their own.
 *
 * `track()` is a safe no-op when analytics isn't enabled or the plan doesn't
 * support custom events, so calling these never breaks the page.
 */

import { track } from "@vercel/analytics";

export type FoundationEvent =
  | "calculator_used"
  | "share_created"
  | "signup_clicked"
  | "started_from_live"
  | "built_from_live";

export function countEvent(event: FoundationEvent): void {
  try {
    track(event);
  } catch {
    // Never let a metrics call interfere with the user's journey.
  }
}
