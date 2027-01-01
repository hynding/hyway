use std::f64::consts::SQRT_2;

/// How long a Monte Carlo tree search plays.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct MonteCarloOptions {
    /// Games played out from the state. Default 1000.
    pub playout_count: usize,
    /// Moves after which a game played out is scored as it stands. Default 1000.
    pub max_playout_moves: usize,
    /// How much a move tried less often is preferred, for scores from -1 to 1. Default the root of 2.
    pub exploration_weight: f64,
}

impl Default for MonteCarloOptions {
    fn default() -> Self {
        Self {
            playout_count: 1000,
            max_playout_moves: 1000,
            exploration_weight: SQRT_2,
        }
    }
}
