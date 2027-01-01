use std::collections::{BTreeMap, BTreeSet};

use super::HornRule;

/// The indices of the rules that each fact matters to, by the facts `facts_of` tells of a rule;
/// `getRulesByFact` in hyway/core.
pub(super) fn rules_by_fact<'a, F: Ord>(
    rules: &'a [HornRule<F>],
    facts_of: impl Fn(&'a HornRule<F>) -> &'a [F],
) -> BTreeMap<&'a F, Vec<usize>> {
    let mut indices: BTreeMap<&F, Vec<usize>> = BTreeMap::new();
    for (index, rule) in rules.iter().enumerate() {
        for fact in facts_of(rule).iter().collect::<BTreeSet<_>>() {
            indices.entry(fact).or_default().push(index);
        }
    }
    indices
}
