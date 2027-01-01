/** How long a model is put right. Every option is optional. */
export interface BaumWelchOptions {
  /** Default 100. */
  readonly maxRounds?: number;
  /** The gain in log likelihood that counts as none. Default 0.000001. */
  readonly tolerance?: number;
}
