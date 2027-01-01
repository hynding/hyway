import {
  getSupportVectorMachine,
  getSupportVectorPrediction,
  type SupportVectorMachine,
} from "hyway/core";
import type { ClassMethod } from "./ClassMethod.ts";
import { VECTOR_PENALTY, VECTOR_STRIDE } from "./constants.ts";

/** Support vector machines after more and more steps. */
export const getVectorLearner =
  (getKernel?: SupportVectorMachine<number>["getKernel"]): ClassMethod["getLearner"] =>
  ({ trainingSet }) =>
  (step) => {
    const options = { penalty: VECTOR_PENALTY, maxSteps: step * VECTOR_STRIDE };
    const machine = getSupportVectorMachine(trainingSet, options, getKernel);
    const kept = machine.vectors.map(({ sample, weight }) => ({
      sample,
      label: machine.labels[weight >= 0 ? 0 : 1],
    }));
    return {
      getLabel: (sample) => getSupportVectorPrediction(machine, sample),
      kept,
      findings: [["Support vectors", kept.length.toString()]],
    };
  };
