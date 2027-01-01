import type { GradientDescentOptions } from "../../optimization/descent/GradientDescentOptions.js";

/** How a logistic regression is found: by gradient descent, with its options. */
export interface LogisticRegressionOptions extends GradientDescentOptions {
  /** How strongly the weights are kept small. Default 0. */
  readonly penalty?: number;
}
