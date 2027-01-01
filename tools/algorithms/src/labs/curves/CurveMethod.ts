import type { TrainingSet } from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { LabValues } from "../../lab/LabValues.ts";

/** What a method learns from. */
interface CurveLesson {
  readonly trainingSet: TrainingSet<number>;
  readonly values: LabValues;
  /** Random numbers, the same each time it is called. */
  readonly getRandom: () => () => number;
}

/** A way to learn a number from samples. */
export interface CurveMethod extends LabMethod {
  readonly stepName: string;
  readonly lastStep: number;
  readonly note: string;
  /** What is told of each place across, after each number of steps from 1 up. */
  readonly getLearner: (lesson: CurveLesson) => (step: number) => (x: number) => number;
}
