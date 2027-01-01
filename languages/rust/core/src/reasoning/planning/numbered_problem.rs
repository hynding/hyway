use std::collections::{BTreeMap, BTreeSet};

use super::clashes::Clashes;
use super::{PlanningAction, PlanningProblem};

/// A problem whose facts are numbers from 0, and whose first actions each keep one fact;
/// `getNumberedProblem` in hyway/core.
pub(super) struct NumberedProblem {
    pub(super) start: Vec<usize>,
    pub(super) goal: Vec<usize>,
    pub(super) actions: Vec<PlanningAction<usize>>,
    pub(super) fact_count: usize,
    /// The actions that undo what another needs or brings about.
    pub(super) rivals: Clashes,
}

impl NumberedProblem {
    pub(super) fn new<F: Ord>(problem: &PlanningProblem<'_, F>) -> Self {
        let mut numbers = BTreeMap::new();
        let start = numbers_of(problem.start, &mut numbers);
        let goal = numbers_of(problem.goal, &mut numbers);
        let given: Vec<PlanningAction<usize>> = problem
            .actions
            .iter()
            .map(|action| {
                let conditions = numbers_of(&action.conditions, &mut numbers);
                let additions = numbers_of(&action.additions, &mut numbers);
                let mut removals = numbers_of(&action.removals, &mut numbers);
                // What an action both removes and adds holds after it.
                removals.retain(|fact| !additions.contains(fact));
                PlanningAction {
                    conditions,
                    additions,
                    removals,
                }
            })
            .collect();
        let fact_count = numbers.len();
        let keepers = (0..fact_count).map(|fact| PlanningAction {
            conditions: vec![fact],
            additions: vec![fact],
            removals: Vec::new(),
        });
        let actions: Vec<PlanningAction<usize>> = keepers.chain(given).collect();
        let rivals = Clashes::new(actions.len(), |index, other_index| {
            let (action, other) = (&actions[index], &actions[other_index]);
            is_undoing(action, other) || is_undoing(other, action)
        });
        Self {
            start,
            goal,
            actions,
            fact_count,
            rivals,
        }
    }
}

/// The numbers of facts, lowest first; gives a new one to each fact that is met for the first time.
fn numbers_of<'a, F: Ord>(facts: &'a [F], numbers: &mut BTreeMap<&'a F, usize>) -> Vec<usize> {
    let mut found = BTreeSet::new();
    for fact in facts {
        let next = numbers.len();
        found.insert(*numbers.entry(fact).or_insert(next));
    }
    found.into_iter().collect()
}

fn is_undoing(action: &PlanningAction<usize>, other: &PlanningAction<usize>) -> bool {
    let mut removals = action.removals.iter();
    removals.any(|fact| other.conditions.contains(fact) || other.additions.contains(fact))
}
