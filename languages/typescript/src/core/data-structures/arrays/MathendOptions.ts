/** How `getAdjacentMathendArray` merges runs of equal values. */
export interface MathendOptions {
  /** The end values slide toward and merging starts from; defaults to `"start"`. */
  side?: "start" | "end";
  /** Turns a merged run's value into the result; defaults to doubling it. */
  equation?: (value: number) => number;
  /** The value of an empty slot, skipped before merging and used to pad after; defaults to 0. */
  emptyValue?: number;
  /** How many equal neighbours merge into one; defaults to 2. */
  matchCount?: number;
}
