import type { RecurrentNetworkOptions } from "./RecurrentNetworkOptions.js";

/** Neurons that are each told what all of them tell, over and over, until it stays the same. */
export interface RecurrentNetwork extends Required<RecurrentNetworkOptions> {
  /** Neuron by neuron: its bias, then a weight for each neuron, itself included. */
  readonly weights: readonly number[];
}
