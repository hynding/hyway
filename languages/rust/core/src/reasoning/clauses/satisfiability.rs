use std::collections::{HashMap, HashSet};

use super::assertions::assert_clauses;
use super::{Clause, SatisfiabilityReason, SatisfiabilityStep};

/// Whether clauses can hold together, and how that was found.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Satisfiability {
    /// Whether each statement holds, statement 1 first; `None` when the clauses cannot hold together.
    pub assignment: Option<Vec<bool>>,
    /// What was taken to hold, in order.
    pub steps: Vec<SatisfiabilityStep>,
}

impl Satisfiability {
    /// Whether all clauses can hold together, and which statements then do (the DPLL algorithm):
    /// takes what is sure first, then guesses, and turns back where a guess fails;
    /// `getSatisfiability` in hyway/core. A statement that does not matter does not hold.
    ///
    /// # Panics
    /// When a statement is 0, with "statements must be whole numbers other than 0".
    #[must_use]
    pub fn new(clauses: &[Clause]) -> Self {
        assert_clauses(clauses);
        let mut steps = Vec::new();
        if clauses.iter().any(Vec::is_empty) {
            let assignment = None;
            return Self { assignment, steps };
        }
        let statements = clauses
            .iter()
            .flatten()
            .map(|literal| place_of(*literal) + 1);
        let statement_count = statements.max().unwrap_or(0);
        let clauses = clauses.iter().map(distinct_literals).collect();
        let assignment = true_literals(clauses, &mut steps).map(|literals| {
            let mut assignment = vec![false; statement_count];
            for literal in literals.into_iter().filter(|&literal| literal > 0) {
                assignment[place_of(literal)] = true;
            }
            assignment
        });
        Self { assignment, steps }
    }
}

/// Where a statement is in an assignment.
fn place_of(literal: i32) -> usize {
    let statement = usize::try_from(literal.unsigned_abs()).expect("a statement fits in an index");
    statement - 1
}

/// The statements of a clause, each once.
fn distinct_literals(clause: &Clause) -> Clause {
    let mut seen = HashSet::new();
    let literals = clause.iter().copied();
    literals.filter(|literal| seen.insert(*literal)).collect()
}

/// Makes all clauses true, or gives `None`; adds the steps it takes to `steps`.
fn true_literals(mut open: Vec<Clause>, steps: &mut Vec<SatisfiabilityStep>) -> Option<Vec<i32>> {
    let mut literals = Vec::new();
    while let Some(step) = sure_step(&open) {
        steps.push(step);
        literals.push(step.literal);
        open = open_clauses(&open, step.literal);
        if open.iter().any(Vec::is_empty) {
            return None;
        }
    }
    let Some(guess) = most_frequent_literal(&open) else {
        return Some(literals);
    };
    let choices = [
        (guess, SatisfiabilityReason::Guess),
        (-guess, SatisfiabilityReason::Turn),
    ];
    choices.into_iter().find_map(|(literal, reason)| {
        steps.push(SatisfiabilityStep { literal, reason });
        let others = true_literals(open_clauses(&open, literal), steps)?;
        let first = literals.iter().copied().chain([literal]);
        Some(first.chain(others).collect())
    })
}

/// A statement that can be taken to hold without a guess.
fn sure_step(clauses: &[Clause]) -> Option<SatisfiabilityStep> {
    if let Some(only) = clauses.iter().find(|clause| clause.len() == 1) {
        return Some(SatisfiabilityStep {
            literal: only[0],
            reason: SatisfiabilityReason::Only,
        });
    }
    let counts = literal_counts(clauses);
    let mut literals = clauses.iter().flatten();
    let pure = literals.find(|&literal| !counts.contains_key(&-literal));
    pure.map(|&literal| SatisfiabilityStep {
        literal,
        reason: SatisfiabilityReason::Pure,
    })
}

/// How many clauses each statement is in.
fn literal_counts(clauses: &[Clause]) -> HashMap<i32, usize> {
    let mut counts = HashMap::new();
    for &literal in clauses.iter().flatten() {
        *counts.entry(literal).or_default() += 1;
    }
    counts
}

/// The statement in the most clauses, the first of equals.
fn most_frequent_literal(clauses: &[Clause]) -> Option<i32> {
    let counts = literal_counts(clauses);
    let literals = clauses.iter().flatten().rev();
    literals.copied().max_by_key(|literal| counts[literal])
}

/// What is left to make true once a statement holds: clauses without it, rid of its opposite.
fn open_clauses(clauses: &[Clause], literal: i32) -> Vec<Clause> {
    let open = clauses.iter().filter(|clause| !clause.contains(&literal));
    let rid = |clause: &Clause| {
        let others = clause.iter().copied();
        others.filter(|&other| other != -literal).collect()
    };
    open.map(rid).collect()
}
