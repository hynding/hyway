import type { EpisodeOptions } from "./EpisodeOptions.js";

/** How Q-learning goes. Every option is optional. */
export interface QLearningOptions extends EpisodeOptions {
  /** The share of steps that try any action instead of the best one known. Default 0.1. */
  readonly explorationRate?: number;
}
