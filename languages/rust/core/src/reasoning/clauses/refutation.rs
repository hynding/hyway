use std::collections::{BTreeMap, BTreeSet};

use super::assertions::assert_clauses;
use super::{Clause, RefutationStep};
use crate::data_structures::queues::PriorityQueue;
use crate::math::count_as_number;

/// Proof that the clauses cannot all hold: steps of two clauses each that end in one with no
/// statement left, or `None` when they can (resolution); `getRefutation` in hyway/core. To prove that
/// something follows from clauses, refute them together with its opposite. The shortest clauses are
/// tried first.
///
/// # Panics
/// When a statement is 0, with "statements must be whole numbers other than 0".
#[must_use]
pub fn refutation(clauses: &[Clause]) -> Option<Vec<RefutationStep>> {
    assert_clauses(clauses);
    if clauses.iter().any(Vec::is_empty) {
        return Some(Vec::new());
    }
    let mut search = Search::new(clauses);
    while let Some(index) = search.waiting.take_first() {
        if search.follow(index) {
            return Some(needed_steps(&search.steps, clauses.len()));
        }
    }
    None
}

/// What was found to follow so far.
#[derive(Default)]
struct Search {
    /// The given clauses, `None` for one that always holds, then those of the steps.
    known: Vec<Option<Clause>>,
    steps: Vec<RefutationStep>,
    seen: BTreeSet<Clause>,
    waiting: PriorityQueue<usize>,
    /// Where the clauses are that were followed up already.
    used: Vec<usize>,
}

impl Search {
    fn new(clauses: &[Clause]) -> Self {
        let mut search = Self::default();
        for clause in clauses {
            match ordered_clause(clause.iter().copied()) {
                Some(clause) if !search.seen.contains(&clause) => search.learn(clause),
                _ => search.known.push(None),
            }
        }
        search
    }

    fn learn(&mut self, clause: Clause) {
        self.seen.insert(clause.clone());
        self.waiting
            .add(self.known.len(), count_as_number(clause.len()));
        self.known.push(Some(clause));
    }

    /// Draws all it can from a clause and those before it; whether that left no statement.
    fn follow(&mut self, index: usize) -> bool {
        let Some(clause) = self.known[index].clone() else {
            return false;
        };
        let known = &self.known;
        let holds_for = |place: &usize, holds: &dyn Fn(&Clause) -> bool| {
            known[*place].as_ref().is_some_and(holds)
        };
        let is_known = |other: &Clause| is_stronger(other, &clause);
        if self.used.iter().any(|place| holds_for(place, &is_known)) {
            return false;
        }
        let is_news = |other: &Clause| !is_stronger(&clause, other);
        self.used.retain(|place| holds_for(place, &is_news));
        for other_index in self.used.clone() {
            let other = self.known[other_index].as_ref();
            let resolvent = other.and_then(|other| resolvent(other, &clause));
            let Some(resolvent) = resolvent.filter(|found| !self.seen.contains(found)) else {
                continue;
            };
            self.steps.push(RefutationStep {
                clause: resolvent.clone(),
                parents: (other_index, index),
            });
            if resolvent.is_empty() {
                return true;
            }
            self.learn(resolvent);
        }
        self.used.push(index);
        false
    }
}

/// The clause with each statement once and in order, or `None` when it always holds.
fn ordered_clause(clause: impl Iterator<Item = i32>) -> Option<Clause> {
    let literals: BTreeSet<i32> = clause.collect();
    if literals.iter().any(|literal| literals.contains(&-literal)) {
        return None;
    }
    let mut ordered: Clause = literals.into_iter().collect();
    ordered.sort_by_key(|literal| literal.abs());
    Some(ordered)
}

/// Whether `clause` says all that `other` does, and maybe more.
fn is_stronger(clause: &Clause, other: &Clause) -> bool {
    clause.len() <= other.len() && clause.iter().all(|literal| other.contains(literal))
}

/// What follows from two clauses that disagree about one statement alone.
fn resolvent(clause: &Clause, other: &Clause) -> Option<Clause> {
    let mut disputed = clause.iter().filter(|&&literal| other.contains(&-literal));
    let &literal = disputed.next()?;
    // Where they disagree about more, what follows always holds.
    if disputed.next().is_some() {
        return None;
    }
    let literals = clause.iter().chain(other).copied();
    ordered_clause(literals.filter(|other| other.abs() != literal.abs()))
}

/// The steps that lead to the last one, which is the only one that matters.
fn needed_steps(steps: &[RefutationStep], given_count: usize) -> Vec<RefutationStep> {
    let mut needed = BTreeSet::from([given_count + steps.len() - 1]);
    for (index, step) in steps.iter().enumerate().rev() {
        if needed.contains(&(given_count + index)) {
            needed.extend([step.parents.0, step.parents.1]);
        }
    }
    let places: Vec<usize> = needed.range(given_count..).copied().collect();
    let new_places: BTreeMap<usize, usize> = places.iter().copied().zip(given_count..).collect();
    let new_place = |parent: usize| new_places.get(&parent).copied().unwrap_or(parent);
    let needed_steps = places.iter().map(|place| &steps[place - given_count]);
    needed_steps
        .map(|step| RefutationStep {
            clause: step.clause.clone(),
            parents: (new_place(step.parents.0), new_place(step.parents.1)),
        })
        .collect()
}
