use super::{AdversarialRules, RatedMove};

/// How far to look past a state, and the scores still worth finding there: each player already has a
/// move elsewhere that gives its end.
#[derive(Clone, Copy)]
struct Window {
    depth: usize,
    low: f64,
    high: f64,
}

fn move_in_window<State, Move: Copy>(
    state: &State,
    mut window: Window,
    rules: &AdversarialRules<
        impl Fn(&State) -> Vec<Move>,
        impl Fn(&State, Move) -> State,
        impl Fn(&State) -> f64,
        impl Fn(&State) -> bool,
    >,
) -> RatedMove<Move> {
    let sense = rules.sense(state);
    let moves = rules.moves_within(state, window.depth);
    let mut best = RatedMove::untried();
    window.depth = window.depth.saturating_sub(1);
    for next_move in moves {
        let reply = move_in_window(&(rules.next_state)(state, next_move), window, rules);
        if sense > 0.0 {
            window.low = window.low.max(reply.score);
        } else {
            window.high = window.high.min(reply.score);
        }
        best.try_move((next_move, &reply), sense);
        if window.low >= window.high {
            break;
        }
    }
    if best.best_move.is_none() {
        best.score = (rules.score)(state);
    }
    best
}

/// Alpha–beta pruning: the move `minimax_move` finds, without looking at replies that cannot change
/// it. The better the order of the moves the rules give, the more it leaves out.
pub fn alpha_beta_move<State, Move: Copy>(
    state: &State,
    max_depth: usize,
    rules: &AdversarialRules<
        impl Fn(&State) -> Vec<Move>,
        impl Fn(&State, Move) -> State,
        impl Fn(&State) -> f64,
        impl Fn(&State) -> bool,
    >,
) -> RatedMove<Move> {
    let window = Window {
        depth: max_depth,
        low: f64::NEG_INFINITY,
        high: f64::INFINITY,
    };
    move_in_window(state, window, rules)
}
