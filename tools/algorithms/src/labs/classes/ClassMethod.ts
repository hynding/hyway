import type { TrainingSet } from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Classifier } from "./Classifier.ts";

/** What a method learns from. */
export interface Lesson {
  readonly trainingSet: TrainingSet<number>;
  readonly values: LabValues;
  /** Random numbers, the same each time it is called. */
  readonly getRandom: () => () => number;
}

/** A way to learn labels from samples. */
export interface ClassMethod extends LabMethod {
  readonly stepName: string;
  readonly lastStep: number;
  readonly note: string;
  /** The most labels it can tell apart; samples of further ones are left out. Default any number. */
  readonly labelLimit?: number;
  /** What is learnt after each number of steps, from 1 up. */
  readonly getLearner: (lesson: Lesson) => (step: number) => Classifier;
}
