use std::collections::{HashMap, HashSet};
use std::hash::Hash;

use super::DivisionRules;

/// A problem whose parts are being solved.
struct OpenProblem<P, K> {
    problem: P,
    key: K,
    part_keys: Vec<K>,
    /// The parts that were not looked at yet, the next one last.
    waiting: Vec<(P, K)>,
}

/// Dynamic programming: solves a problem by way of its parts, as
/// [`divided_solution`](super::divided_solution) does, and remembers the solution of each, so that
/// one that comes up again costs nothing; `getMemoizedSolution` in hyway/core. Problems are the same
/// when `key_of` tells the same of them. Parts may go as deep as memory does.
///
/// # Panics
/// When a problem comes up again among its own parts, with "a problem must not be a part of itself".
pub fn memoized_solution<P, S: Clone, K: Clone + Eq + Hash>(
    problem: P,
    rules: &DivisionRules<impl Fn(&P) -> Vec<P>, impl Fn(&P, Vec<S>) -> S>,
    key_of: impl Fn(&P) -> K,
) -> S {
    let open = |problem: P, key: K| {
        let parts = (rules.parts)(&problem);
        let part_keys: Vec<K> = parts.iter().map(&key_of).collect();
        let waiting = parts.into_iter().zip(part_keys.iter().cloned()).rev();
        OpenProblem {
            problem,
            key,
            waiting: waiting.collect(),
            part_keys,
        }
    };
    let mut solutions: HashMap<K, S> = HashMap::new();
    let first_key = key_of(&problem);
    let mut open_keys = HashSet::from([first_key.clone()]);
    let mut current = open(problem, first_key);
    // From the problem itself down to the one before the one at hand, each a part of the last.
    let mut path = Vec::new();
    loop {
        if let Some((part, key)) = current.waiting.pop() {
            if solutions.contains_key(&key) {
                continue;
            }
            assert!(
                open_keys.insert(key.clone()),
                "a problem must not be a part of itself"
            );
            path.push(std::mem::replace(&mut current, open(part, key)));
            continue;
        }
        let part_solutions = current.part_keys.iter().map(|key| solutions[key].clone());
        let solution = (rules.solution)(&current.problem, part_solutions.collect());
        open_keys.remove(&current.key);
        let Some(parent) = path.pop() else {
            return solution;
        };
        solutions.insert(current.key, solution);
        current = parent;
    }
}
