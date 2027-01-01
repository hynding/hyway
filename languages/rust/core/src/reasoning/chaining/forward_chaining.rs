use std::collections::BTreeSet;

use super::rules_by_fact::rules_by_fact;
use super::{Inference, Knowledge};

/// Everything that follows from what is known, in the order it is found (forward chaining);
/// `getForwardChaining` in hyway/core. Looks at each condition of each rule once.
#[must_use]
pub fn forward_chaining<'a, F: Clone + Ord>(knowledge: &Knowledge<'a, F>) -> Vec<Inference<F>> {
    let &Knowledge { facts, rules } = knowledge;
    let rules_by_condition = rules_by_fact(rules, |rule| &rule.conditions);
    let conditions = rules.iter().map(|rule| &rule.conditions);
    let mut unmet_counts: Vec<usize> = conditions
        .map(|conditions| conditions.iter().collect::<BTreeSet<_>>().len())
        .collect();
    let mut known: BTreeSet<&F> = BTreeSet::new();
    // What is known, in the order it is to be looked at.
    let mut queue: Vec<&F> = facts.iter().filter(|fact| known.insert(fact)).collect();
    let mut inferences = Vec::new();
    let mut infer = |rule: usize, queue: &mut Vec<&'a F>| {
        let conclusion = &rules[rule].conclusion;
        if known.insert(conclusion) {
            queue.push(conclusion);
            inferences.push(Inference {
                fact: conclusion.clone(),
                rule,
            });
        }
    };
    for (rule, count) in unmet_counts.iter().enumerate() {
        if *count == 0 {
            infer(rule, &mut queue);
        }
    }
    let mut place = 0;
    while let Some(&fact) = queue.get(place) {
        for &rule in rules_by_condition.get(fact).into_iter().flatten() {
            unmet_counts[rule] -= 1;
            if unmet_counts[rule] == 0 {
                infer(rule, &mut queue);
            }
        }
        place += 1;
    }
    inferences
}
