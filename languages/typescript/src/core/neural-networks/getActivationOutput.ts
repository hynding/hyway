import type { Activation } from "./Activation.js";

/** What a neuron tells when `sum` is what it is told. */
export const getActivationOutput = (activation: Activation, sum: number): number => {
  switch (activation) {
    case "relu":
      return Math.max(0, sum);
    case "sigmoid":
      return 1 / (1 + Math.exp(-sum));
    case "tanh":
      return Math.tanh(sum);
  }
};
