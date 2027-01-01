import type { Frame } from "../../lab/Frame.ts";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { LabValues } from "../../lab/LabValues.ts";

/** What a method looks for groups in. */
export interface GroupLesson {
  readonly samples: readonly (readonly number[])[];
  readonly values: LabValues;
  /** Random numbers, the same each time it is called. */
  readonly getRandom: () => () => number;
}

/** A way to find out how samples without labels lie. */
export interface GroupMethod extends LabMethod {
  readonly stepName: string;
  readonly firstStep?: number;
  readonly getLastStep: (sampleCount: number, values: LabValues) => number;
  readonly note: string;
  /** What there is to see after each number of steps, the note left out. */
  readonly getLearner: (lesson: GroupLesson) => (step: number) => Pick<Frame, "marks" | "facts">;
}
