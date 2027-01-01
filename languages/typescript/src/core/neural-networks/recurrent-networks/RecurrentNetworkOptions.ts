import type { Activation } from "../Activation.js";

/** How many neurons there are of each kind, and what they make of their sums. */
export interface RecurrentNetworkOptions {
  /** Neurons that are told a feature of the sample each; they come first. */
  readonly inputCount: number;
  /** Neurons between. Default 0. */
  readonly hiddenCount?: number;
  /** Neurons whose output is the network's; they come last. */
  readonly outputCount: number;
  /** Default `tanh`. */
  readonly activation?: Activation;
}
