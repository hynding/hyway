import type { Activation } from "./Activation.js";

/** How fast what a neuron tells changes with what it is told, when it tells `output`. */
export const getActivationSlope = (activation: Activation, output: number): number => {
  switch (activation) {
    case "relu":
      return output > 0 ? 1 : 0;
    case "sigmoid":
      return output * (1 - output);
    case "tanh":
      return 1 - output * output;
  }
};
