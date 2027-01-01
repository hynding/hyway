import type { EpisodeStep } from "./EpisodeStep.js";

/** One that acts and learns from what comes of it. */
export interface EpisodeLearner {
  readonly chooseAction: (state: number) => number;
  readonly learn: (step: EpisodeStep) => void;
}
