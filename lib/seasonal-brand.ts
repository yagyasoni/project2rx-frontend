// Seasonal logo switch.
//
// The Christmas logos and favicons (public/christmas/) are shown between the
// two dates below (US Eastern time): from launch on 21 December through the
// end of Christmas Day. Outside that window the regular files in public/ are
// served — nothing to redeploy or revert.
//
// To run it again next year, move both dates forward.
const CHRISTMAS_STARTS_AT = Date.parse("2026-12-21T15:00:00-05:00");
const CHRISTMAS_ENDS_AT = Date.parse("2026-12-26T00:00:00-05:00");

export function isChristmasSeason(now: number = Date.now()): boolean {
  return now >= CHRISTMAS_STARTS_AT && now < CHRISTMAS_ENDS_AT;
}

/** Seconds until the logos next change, or null if no change is ahead. */
export function secondsUntilNextSwitch(now: number = Date.now()): number | null {
  const next = [CHRISTMAS_STARTS_AT, CHRISTMAS_ENDS_AT].find((t) => t > now);
  return next === undefined ? null : Math.ceil((next - now) / 1000);
}
