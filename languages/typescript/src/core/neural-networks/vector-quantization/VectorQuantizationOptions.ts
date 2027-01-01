/** How prototypes are learnt. Every option is optional. */
export interface VectorQuantizationOptions {
  /** How many prototypes each label gets, as far as it has samples. Default 1. */
  readonly prototypesPerLabel?: number;
  /** The share of the way a prototype moves for the first sample; it falls to 0. Default 0.3. */
  readonly learningRate?: number;
  /** Times each sample is used. Default 20. */
  readonly epochCount?: number;
}
