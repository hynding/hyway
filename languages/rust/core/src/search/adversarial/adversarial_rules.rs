/// What a search asks about a game of two players who want the opposite, each seeing everything.
/// Every rule is a closure that borrows the state.
#[derive(Clone, Copy, Debug)]
pub struct AdversarialRules<Moves, NextState, Score, IsMaximizing> {
    /// The moves of the player whose turn it is, the most promising first; none when the game is over.
    pub moves: Moves,
    /// The state a move leads to.
    pub next_state: NextState,
    /// How good a state is: high for the maximizing player, low for the other.
    pub score: Score,
    /// Whether it is the maximizing player's turn.
    pub is_maximizing: IsMaximizing,
}

impl<Moves, NextState, Score, IsMaximizing>
    AdversarialRules<Moves, NextState, Score, IsMaximizing>
{
    /// The moves worth looking at with `depth` still to go: none at 0.
    pub(super) fn moves_within<State, Move>(&self, state: &State, depth: usize) -> Vec<Move>
    where
        Moves: Fn(&State) -> Vec<Move>,
    {
        if depth == 0 {
            return Vec::new();
        }
        (self.moves)(state)
    }

    /// Which way the player to move wants the score to go: 1 up, -1 down.
    pub(super) fn sense<State>(&self, state: &State) -> f64
    where
        IsMaximizing: Fn(&State) -> bool,
    {
        if (self.is_maximizing)(state) {
            1.0
        } else {
            -1.0
        }
    }
}
