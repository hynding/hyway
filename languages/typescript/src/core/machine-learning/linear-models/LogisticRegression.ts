import type { LinearModel } from "./LinearModel.js";

/** A linear model per label; the higher what it makes of a sample, the likelier its label. */
export interface LogisticRegression<Label> {
  /** In order of first appearance in the training set. */
  readonly labels: readonly Label[];
  /** The model of each label, in the same order. */
  readonly models: readonly LinearModel[];
}
