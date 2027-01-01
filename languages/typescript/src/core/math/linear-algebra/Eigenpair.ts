/** A direction that a matrix stretches without turning it. */
export interface Eigenpair {
  /** How many times as long the vector gets. */
  readonly value: number;
  /** Of length 1, its largest number above 0. */
  readonly vector: readonly number[];
}
