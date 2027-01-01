/** How a gradient descent goes down. Every option is optional. */
export interface GradientDescentOptions {
  /** How far a step goes for the slope it stands on. Default 0.1. */
  readonly learningRate?: number;
  /** How much of its last step a step keeps, from 0 to 1. Default 0. */
  readonly momentum?: number;
  /** Default 1000. */
  readonly maxSteps?: number;
  /** The steepness that counts as level. Default 0.000001. */
  readonly tolerance?: number;
}
