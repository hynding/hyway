use std::collections::BTreeMap;
use std::rc::Rc;
use std::slice;

use super::rules_by_fact::rules_by_fact;
use super::{HornRule, Knowledge, Proof};

/// No goal that is being proved was asked for again.
const NO_GOAL: usize = usize::MAX;

/// Why the goal holds, or `None` when it does not follow from what is known (backward chaining):
/// goes from the goal to the rules that give it, and on to their conditions, so it looks only at what
/// the goal depends on; `getBackwardChaining` in hyway/core. Of several rules, the first that works is
/// taken.
#[must_use]
pub fn backward_chaining<'a, F: Clone + Ord>(
    goal: &'a F,
    knowledge: &Knowledge<'a, F>,
) -> Option<Rc<Proof<F>>> {
    Prover::new(knowledge).proof(goal)
}

/// Proves facts one for the sake of another, and remembers how each went.
struct Prover<'a, F> {
    rules: &'a [HornRule<F>],
    rules_by_conclusion: BTreeMap<&'a F, Vec<usize>>,
    settled: BTreeMap<&'a F, Option<Rc<Proof<F>>>>,
    /// The goals being proved, each for the sake of the one before it, by their place.
    places: BTreeMap<&'a F, usize>,
    /// The first of them that was asked for again, for its own sake.
    first_asked_again: usize,
}

impl<'a, F: Clone + Ord> Prover<'a, F> {
    fn new(&Knowledge { facts, rules }: &Knowledge<'a, F>) -> Self {
        let known_proof = |fact: &F| {
            Rc::new(Proof {
                fact: fact.clone(),
                rule: None,
                reasons: Vec::new(),
            })
        };
        let facts = facts.iter();
        Self {
            rules,
            rules_by_conclusion: rules_by_fact(rules, |rule| slice::from_ref(&rule.conclusion)),
            settled: facts.map(|fact| (fact, Some(known_proof(fact)))).collect(),
            places: BTreeMap::new(),
            first_asked_again: NO_GOAL,
        }
    }

    fn proof(&mut self, fact: &'a F) -> Option<Rc<Proof<F>>> {
        if let Some(known) = self.settled.get(fact) {
            return known.clone();
        }
        let Some(&place) = self.places.get(fact) else {
            return self.new_proof(fact);
        };
        self.first_asked_again = self.first_asked_again.min(place);
        None
    }

    fn new_proof(&mut self, fact: &'a F) -> Option<Rc<Proof<F>>> {
        let asked_before = self.first_asked_again;
        let place = self.places.len();
        self.first_asked_again = NO_GOAL;
        self.places.insert(fact, place);
        let proof = self.first_proof(fact);
        self.places.remove(fact);
        // One that failed for want of a goal before it may still hold once that goal does.
        if proof.is_some() || self.first_asked_again >= place {
            self.settled.insert(fact, proof.clone());
            self.first_asked_again = asked_before;
        }
        self.first_asked_again = self.first_asked_again.min(asked_before);
        proof
    }

    fn first_proof(&mut self, fact: &'a F) -> Option<Rc<Proof<F>>> {
        let rules = self.rules;
        let indices = self.rules_by_conclusion.get(fact)?.clone();
        indices.into_iter().find_map(|rule| {
            let conditions = rules[rule].conditions.iter();
            let reasons: Option<Vec<_>> = conditions.map(|fact| self.proof(fact)).collect();
            reasons.map(|reasons| {
                Rc::new(Proof {
                    fact: fact.clone(),
                    rule: Some(rule),
                    reasons,
                })
            })
        })
    }
}
