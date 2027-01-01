/** How value iteration goes. Every option is optional. */
export interface ValueIterationOptions {
  /** What a reward one step later is worth, from 0 to 1. Default 0.9. */
  readonly discount?: number;
  /** Default 1000. */
  readonly maxRounds?: number;
  /** The change of a value that counts as none. Default 0.000001. */
  readonly tolerance?: number;
}
