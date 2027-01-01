/** How a mixture is found. */
export interface GaussianMixtureOptions {
  /** How many bells to find. */
  readonly partCount: number;
  /** Default 100. */
  readonly maxRounds?: number;
  /** The gain in log likelihood that counts as none. Default 0.000001. */
  readonly tolerance?: number;
}
