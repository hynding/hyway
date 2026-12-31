use crate::hyway::{HywayExpression, HywayQuantity};
use HywayExpression as E;

const EMPTY: &str = "empty";

/// The search that finds something where `(those ... where ...) is empty` does not hold, so that
/// the list is not made only to be counted; `None` for any other comparison.
pub fn empty_search(left: &HywayExpression, right: &HywayExpression) -> Option<HywayExpression> {
    let E::Those {
        name,
        list,
        condition,
    } = left
    else {
        return None;
    };
    matches!(right, E::Name(name) if name == EMPTY).then(|| E::Search {
        quantity: HywayQuantity::Any,
        name: name.clone(),
        list: list.clone(),
        condition: condition.clone(),
    })
}
