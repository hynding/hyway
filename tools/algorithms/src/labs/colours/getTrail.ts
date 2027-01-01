import type { SatisfiabilityStep } from "hyway/core";

/**
 * The statements that stand after some steps of a search for an example. When the opposite of a guess
 * is tried, the guess and all that came of it no longer stand.
 */
export const getTrail = (steps: readonly SatisfiabilityStep[]): Set<number> => {
  const trail: number[] = [];
  for (const { literal, reason } of steps) {
    if (reason === "turn") trail.length = Math.max(trail.indexOf(-literal), 0);
    trail.push(literal);
  }
  return new Set(trail);
};
