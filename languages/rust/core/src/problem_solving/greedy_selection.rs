use super::SelectionRules;

/// A greedy selection: goes through the items once, the lowest cost first, and takes each that goes
/// with those taken before; `getGreedySelection` in hyway/core. It never takes one back, so it is
/// quick, and the best there is only where a good first choice never spoils the rest.
pub fn greedy_selection<T: Clone>(
    items: &[T],
    rules: &SelectionRules<impl Fn(&T) -> f64, impl Fn(&[T], &T) -> bool>,
) -> Vec<T> {
    let mut waiting: Vec<&T> = items.iter().collect();
    // Adding 0 turns -0 into 0, which the comparison would tell apart.
    let cost = |item: &T| (rules.cost)(item) + 0.0;
    waiting.sort_by(|item, other| cost(item).total_cmp(&cost(other)));
    let mut selection = Vec::new();
    for item in waiting {
        if (rules.can_add)(&selection, item) {
            selection.push(item.clone());
        }
    }
    selection
}
