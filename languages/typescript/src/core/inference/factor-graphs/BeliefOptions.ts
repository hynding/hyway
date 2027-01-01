/** How long beliefs are passed on. Every option is optional. */
export interface BeliefOptions {
  /** Default 100. */
  readonly maxRounds?: number;
  /** The change of a chance that counts as none. Default 0.000001. */
  readonly tolerance?: number;
}
