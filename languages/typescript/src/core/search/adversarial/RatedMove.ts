/** The move a search chose. */
export interface RatedMove<Move> {
  /** The best move it found; null when there is none to make. */
  readonly move: Move | null;
  /** What the move leads to, scored as the rules score a state. */
  readonly score: number;
  /** How many states the search looked at. */
  readonly visitCount: number;
}
