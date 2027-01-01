import type { HiddenMarkovModel } from "./HiddenMarkovModel.js";

/** A model put right by what was seen. */
export interface BaumWelchResult {
  readonly model: HiddenMarkovModel;
  /** The logarithm of the chance of the sequences by the model of the round before the last. */
  readonly logLikelihood: number;
  /** Whether another round would gain nothing. */
  readonly isSettled: boolean;
}
