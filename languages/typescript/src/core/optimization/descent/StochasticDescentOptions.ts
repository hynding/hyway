/** How a stochastic gradient descent goes down. Every option is optional. */
export interface StochasticDescentOptions {
  /** How far a step goes for the slope it stands on. Default 0.01. */
  readonly learningRate?: number;
  /** How much of its last step a step keeps, from 0 to 1. Default 0. */
  readonly momentum?: number;
  /** Times each sample is used. Default 10. */
  readonly epochCount?: number;
  /** Samples whose slopes a step takes the mean of. Default 1. */
  readonly batchSize?: number;
}
