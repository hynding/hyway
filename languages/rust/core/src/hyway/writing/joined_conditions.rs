use super::Written;
use crate::hyway::{HywayExpression, HywayGuardWord};
use HywayExpression as E;

/// What joins the conditions one is written as.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Joint {
    /// `&&`
    All,
    /// `||`
    Any,
}

/// Whether a condition is written as others joined by `&&` or by `||`; `None` when as neither.
fn joint(condition: &HywayExpression, word: HywayGuardWord) -> Option<Joint> {
    let is_when = word == HywayGuardWord::When;
    match condition {
        E::Not(value) => joint(value, word.opposite()),
        E::And(_) | E::Or(_) if matches!(condition, E::And(_)) == is_when => Some(Joint::All),
        E::And(_) | E::Or(_) => Some(Joint::Any),
        _ => None,
    }
}

/// The `terms` of `whole`, an `and` or an `or`, each written by `term_code` and joined by `&&` or
/// `||`: not (a or b) is written as (not a) and (not b), the way the games do. `term_code` is also
/// told whether a term joins others the other way or is one of two, and so stands in parentheses:
/// an opposite turns `and` into `or`.
pub fn joined_conditions(
    (whole, terms): (&HywayExpression, &[HywayExpression]),
    word: HywayGuardWord,
    term_code: impl Fn(&HywayExpression, bool) -> Written,
) -> Written {
    let whole = joint(whole, word);
    let written: Written<Vec<_>> = terms
        .iter()
        .map(|term| {
            let inner = joint(term, word);
            let is_joined_apart = inner.is_some() && inner != whole;
            term_code(term, is_joined_apart || matches!(term, E::Choose { .. }))
        })
        .collect();
    let is_all = whole == Some(Joint::All);
    Ok(written?.join(if is_all { " && " } else { " || " }))
}
