import { getSupportVectorScore } from "./getSupportVectorScore.js";
import type { SupportVectorMachine } from "./SupportVectorMachine.js";

/** The label of the side of the border that the sample is on. */
export const getSupportVectorPrediction = <Label>(
  machine: SupportVectorMachine<Label>,
  sample: readonly number[],
): Label => machine.labels[getSupportVectorScore(machine, sample) >= 0 ? 0 : 1];
