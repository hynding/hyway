import type { Activation } from "../Activation.js";
import type { OutputActivation } from "./OutputActivation.js";

/** How a network is laid out. */
export interface DenseNetworkOptions {
  /** How many inputs there are, then how many neurons each layer has; the last ones are the outputs. */
  readonly layerSizes: readonly number[];
  /** What the layers before the last make of their sums. Default `tanh`. */
  readonly hiddenActivation?: Activation;
  /** What the last layer makes of its sums. Default `identity`. */
  readonly outputActivation?: OutputActivation;
}
