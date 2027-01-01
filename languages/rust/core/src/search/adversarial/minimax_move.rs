use super::{AdversarialRules, RatedMove};

/// The best move when both players look `max_depth` moves ahead and play their best; the first of
/// equally good ones. It looks at every state in reach: `alpha_beta_move` finds the same move sooner.
pub fn minimax_move<State, Move: Copy>(
    state: &State,
    max_depth: usize,
    rules: &AdversarialRules<
        impl Fn(&State) -> Vec<Move>,
        impl Fn(&State, Move) -> State,
        impl Fn(&State) -> f64,
        impl Fn(&State) -> bool,
    >,
) -> RatedMove<Move> {
    let sense = rules.sense(state);
    let mut best = RatedMove::untried();
    for next_move in rules.moves_within(state, max_depth) {
        let next = (rules.next_state)(state, next_move);
        let reply = minimax_move(&next, max_depth - 1, rules);
        best.try_move((next_move, &reply), sense);
    }
    if best.best_move.is_none() {
        best.score = (rules.score)(state);
    }
    best
}
