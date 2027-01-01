import type { DenseNetworkOptions } from "./DenseNetworkOptions.js";

/** Layers of neurons, each of which is told what all neurons of the layer before tell. */
export interface DenseNetwork extends Required<DenseNetworkOptions> {
  /** Layer by layer, and neuron by neuron: its bias, then a weight for each neuron it listens to. */
  readonly weights: readonly number[];
}
