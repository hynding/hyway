/** A way down a landscape that a lab's settings ask for. */
export interface Descent {
  readonly getCost: (point: readonly number[]) => number;
  readonly start: readonly number[];
  readonly learningRate: number;
  readonly momentum: number;
  /** Random numbers, the same each time it is called. */
  readonly getRandom: () => () => number;
}
