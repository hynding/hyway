/** How a matrix is taken apart. */
export interface NonnegativeFactorsOptions {
  /** How many parts to find. */
  readonly partCount: number;
  /** How many times to put the factors right. Default 200. */
  readonly roundCount?: number;
}
