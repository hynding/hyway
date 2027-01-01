import type { GaussianPart } from "./GaussianPart.js";

/** Bells that samples come from. */
export interface GaussianMixture {
  readonly parts: readonly GaussianPart[];
  /** The logarithm of how likely the samples were by the parts of the round before the last. */
  readonly logLikelihood: number;
  /** Whether another round would gain nothing. */
  readonly isSettled: boolean;
}
