/** How something learns from episodes. Every option is optional. */
export interface EpisodeOptions {
  /** Default 500. */
  readonly episodeCount?: number;
  /** The most steps before an episode is given up. Default 100. */
  readonly maxSteps?: number;
  /** What a reward one step later is worth, from 0 to 1. Default 0.9. */
  readonly discount?: number;
  /** How far each step moves what is learnt, above 0. Default 0.1. */
  readonly learningRate?: number;
}
