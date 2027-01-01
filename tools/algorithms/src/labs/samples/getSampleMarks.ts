import type { Mark } from "../../lab/Mark.ts";
import type { Tone } from "../../lab/Tone.ts";
import { PLOT, SAMPLE_RADIUS } from "./constants.ts";

/** A dot for each sample, in the colour `getTone` gives by its index. */
export const getSampleMarks = (
  samples: readonly (readonly number[])[],
  getTone: (index: number) => Tone,
): Mark[] =>
  samples.map((sample, index) => ({
    kind: "dot",
    ...PLOT.getPlace(sample),
    radius: SAMPLE_RADIUS,
    tone: getTone(index),
  }));
