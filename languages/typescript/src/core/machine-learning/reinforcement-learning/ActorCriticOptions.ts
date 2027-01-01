import type { EpisodeOptions } from "./EpisodeOptions.js";

/** How actor–critic goes. Every option is optional; the learning rate is the actor's. */
export interface ActorCriticOptions extends EpisodeOptions {
  /** How far each step moves the critic, above 0. Default 0.1. */
  readonly criticLearningRate?: number;
}
