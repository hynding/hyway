/** Which states of the walk to keep. Every option is optional. */
export interface MetropolisOptions {
  /** How many to keep. Default 1000. */
  readonly sampleCount?: number;
  /** How many steps to take before the first is kept, to get away from the start. Default 100. */
  readonly burnInCount?: number;
  /** How many steps to take for each that is kept. Default 1. */
  readonly stepsPerSample?: number;
}
