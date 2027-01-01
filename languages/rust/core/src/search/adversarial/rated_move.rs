/// The move a search chose.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RatedMove<Move> {
    /// The best move it found; `None` when there is none to make.
    pub best_move: Option<Move>,
    /// What the move leads to, scored as the rules score a state.
    pub score: f64,
    /// How many states the search looked at.
    pub visit_count: usize,
}

impl<Move> RatedMove<Move> {
    /// A state the search looks at, before any of its moves.
    pub(super) fn untried() -> Self {
        Self {
            best_move: None,
            score: 0.0,
            visit_count: 1,
        }
    }

    /// Counts what was looked at below a move, and keeps the move when it scores better than the
    /// best so far. `sense` is 1 for the maximizing player and -1 for the other.
    pub(super) fn try_move(&mut self, (next_move, reply): (Move, &Self), sense: f64) {
        self.visit_count += reply.visit_count;
        if self.best_move.is_none() || sense * reply.score > sense * self.score {
            self.best_move = Some(next_move);
            self.score = reply.score;
        }
    }
}
