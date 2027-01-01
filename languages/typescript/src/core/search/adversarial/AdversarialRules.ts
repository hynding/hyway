/** What a search asks about a game of two players who want the opposite, each seeing everything. */
export interface AdversarialRules<State, Move> {
  /** The moves of the player whose turn it is, the most promising first; none when the game is over. */
  readonly getMoves: (state: State) => readonly Move[];
  /** The state a move leads to. */
  readonly getNextState: (state: State, move: Move) => State;
  /** How good a state is: high for the maximizing player, low for the other. */
  readonly getScore: (state: State) => number;
  /** Whether it is the maximizing player's turn. */
  readonly isMaximizing: (state: State) => boolean;
}
