/** Where a layer is in a network. */
export interface Layer {
  readonly inputCount: number;
  readonly neuronCount: number;
  /** Where its first weight is. */
  readonly start: number;
}
