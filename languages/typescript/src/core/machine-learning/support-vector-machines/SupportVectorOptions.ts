/** How a support vector machine is trained. Every option is optional. */
export interface SupportVectorOptions {
  /** What a sample on the wrong side costs: the lower, the softer the border. Default 1. */
  readonly penalty?: number;
  /** How far from the best the border may stay. Default 0.001. */
  readonly tolerance?: number;
  /** Default 10000. */
  readonly maxSteps?: number;
}
