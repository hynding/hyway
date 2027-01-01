/**
 * A statement taken to hold, and why: it is all that is left of a clause (`only`), its opposite is
 * nowhere (`pure`), it is a guess (`guess`), or its opposite was a guess that failed (`turn`).
 */
export interface SatisfiabilityStep {
  readonly literal: number;
  readonly reason: "only" | "pure" | "guess" | "turn";
}
