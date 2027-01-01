/** How long a Monte Carlo tree search plays. Every option is optional. */
export interface MonteCarloOptions {
  /** Games played out from the state. Default 1000. */
  readonly playoutCount?: number;
  /** Moves after which a game played out is scored as it stands. Default 1000. */
  readonly maxPlayoutMoves?: number;
  /** How much a move tried less often is preferred, for scores from -1 to 1. Default the root of 2. */
  readonly explorationWeight?: number;
}
