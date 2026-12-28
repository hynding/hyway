/** Aims at the middle of a pick's share of [0, 1), clear of both its edges. */
const HALF = 0.5;

/**
 * A random that makes draws of whole numbers from 0 up to `count` (not included) turn out as
 * `picks`, one after another and starting over after the last. For tests. Throws a RangeError
 * when there are no picks.
 */
export const getScriptedRandom = (picks: readonly number[], count: number): (() => number) => {
  if (picks.length === 0) throw new RangeError("there must be at least one pick");
  let drawn = 0;
  return () => {
    const pick = picks[drawn % picks.length] ?? 0;
    drawn += 1;
    return (pick + HALF) / count;
  };
};
