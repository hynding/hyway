use super::{AdversarialRules, MonteCarloOptions, RatedMove};
use crate::assertions::assert_at_least;
use crate::data_structures::arrays::random_item;
use crate::math::count_as_number;
use crate::math::random::Rng;

/// Where in a tree its first branch is.
const ROOT: usize = 0;

/// A state in the tree, with the moves that lead to others: as many as there are children are tried.
struct Branch<State, Move> {
    state: State,
    /// Where in the tree the branch it grew from is; `None` at the root.
    parent: Option<usize>,
    /// 1 when the maximizing player is to move, -1 when the other is.
    sense: f64,
    moves: Vec<Move>,
    children: Vec<usize>,
    playout_count: usize,
    /// The scores of the games played out below it, added up.
    score_sum: f64,
}

impl<State, Move> Branch<State, Move> {
    fn mean_score(&self) -> f64 {
        self.score_sum / count_as_number(self.playout_count)
    }
}

/// Every branch, the root first, and what it grows by.
struct Tree<'a, State, Move, Rules> {
    branches: Vec<Branch<State, Move>>,
    rules: &'a Rules,
    options: MonteCarloOptions,
}

impl<State, Move, Moves, NextState, Score, IsMaximizing>
    Tree<'_, State, Move, AdversarialRules<Moves, NextState, Score, IsMaximizing>>
where
    State: Clone,
    Move: Copy,
    Moves: Fn(&State) -> Vec<Move>,
    NextState: Fn(&State, Move) -> State,
    Score: Fn(&State) -> f64,
    IsMaximizing: Fn(&State) -> bool,
{
    fn add_branch(&mut self, state: State, parent: Option<usize>) -> usize {
        self.branches.push(Branch {
            parent,
            sense: self.rules.sense(&state),
            moves: (self.rules.moves)(&state),
            state,
            children: Vec::new(),
            playout_count: 0,
            score_sum: 0.0,
        });
        self.branches.len() - 1
    }

    /// How much a child is worth playing out next: good so far for the player to move, or tried less
    /// than others.
    fn promise(&self, parent: &Branch<State, Move>, child: usize) -> f64 {
        let child = &self.branches[child];
        let unsureness = count_as_number(parent.playout_count).ln();
        let unsureness = (unsureness / count_as_number(child.playout_count)).sqrt();
        parent.sense * child.mean_score() + self.options.exploration_weight * unsureness
    }

    /// Follows the promising children down to a branch with an untried move, and tries it.
    fn grow(&mut self) -> usize {
        let mut index = ROOT;
        loop {
            let branch = &self.branches[index];
            if let Some(&untried) = branch.moves.get(branch.children.len()) {
                let state = (self.rules.next_state)(&branch.state, untried);
                let child = self.add_branch(state, Some(index));
                self.branches[index].children.push(child);
                return child;
            }
            let promising = branch
                .children
                .iter()
                .map(|&child| (child, self.promise(branch, child)))
                .reduce(|best, other| if other.1 > best.1 { other } else { best });
            let Some((next, _)) = promising else {
                return index;
            };
            index = next;
        }
    }

    /// The score a game from the branch ends with when both players move at random.
    fn playout_score(&self, index: usize, rng: &mut impl Rng) -> f64 {
        let mut state = self.branches[index].state.clone();
        for _ in 0..self.options.max_playout_moves {
            let moves = (self.rules.moves)(&state);
            let Some(&next_move) = random_item(&moves, rng) else {
                break;
            };
            state = (self.rules.next_state)(&state, next_move);
        }
        (self.rules.score)(&state)
    }

    /// Adds a game's score to the branch it was played out from and every one that led there.
    fn record(&mut self, index: usize, score: f64) {
        let mut next = Some(index);
        while let Some(index) = next {
            let branch = &mut self.branches[index];
            branch.playout_count += 1;
            branch.score_sum += score;
            next = branch.parent;
        }
    }

    /// The root's move that most games were played out after, the first of equals.
    fn into_most_played(mut self) -> RatedMove<Move> {
        let mut root = self.branches.remove(ROOT);
        let child = |place: usize| &self.branches[root.children[place] - 1];
        let most_played = (0..root.children.len()).reduce(|best, other| {
            if child(other).playout_count > child(best).playout_count {
                other
            } else {
                best
            }
        });
        let score = most_played.map_or_else(
            || (self.rules.score)(&root.state),
            |place| child(place).mean_score(),
        );
        RatedMove {
            best_move: most_played.map(|place| root.moves.swap_remove(place)),
            score,
            visit_count: root.playout_count.max(1),
        }
    }
}

/// Monte Carlo tree search (UCT): plays games out at random and spends more of them on the moves that
/// turn out well, then gives the move it tried most. The rules need to score only games that are
/// over, best from -1 to 1. The score is the mean of the games played out after the move.
///
/// # Panics
/// When `playout_count` or `max_playout_moves` is 0, with "playout count must be a whole number of at
/// least 1".
pub fn monte_carlo_move<State: Clone, Move: Copy>(
    state: &State,
    (rules, options): (
        &AdversarialRules<
            impl Fn(&State) -> Vec<Move>,
            impl Fn(&State, Move) -> State,
            impl Fn(&State) -> f64,
            impl Fn(&State) -> bool,
        >,
        MonteCarloOptions,
    ),
    rng: &mut impl Rng,
) -> RatedMove<Move> {
    assert_at_least(options.playout_count, 1, "playout count");
    assert_at_least(options.max_playout_moves, 1, "max playout moves");
    let mut tree = Tree {
        branches: Vec::new(),
        rules,
        options,
    };
    tree.add_branch(state.clone(), None);
    if !tree.branches[ROOT].moves.is_empty() {
        for _ in 0..options.playout_count {
            let grown = tree.grow();
            let score = tree.playout_score(grown, rng);
            tree.record(grown, score);
        }
    }
    tree.into_most_played()
}
