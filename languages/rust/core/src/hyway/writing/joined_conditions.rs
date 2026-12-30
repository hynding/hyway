use std::mem::discriminant;

use super::Written;
use crate::hyway::{HywayExpression, HywayGuardWord};
use HywayExpression as E;

/// The `terms` of `whole`, an `and` or an `or`, each written by `term_code` and joined by `&&` or
/// `||`: not (a or b) is written as (not a) and (not b), the way the games do. Conditions of the
/// other kind among them stand in parentheses.
pub fn joined_conditions(
    (whole, terms): (&HywayExpression, &[HywayExpression]),
    word: HywayGuardWord,
    term_code: impl Fn(&HywayExpression) -> Written,
) -> Written {
    let is_all = matches!(whole, E::And(_)) == (word == HywayGuardWord::When);
    let is_other = |term: &HywayExpression| {
        matches!(term, E::Or(_) | E::And(_)) && discriminant(term) != discriminant(whole)
    };
    let written: Written<Vec<_>> = terms
        .iter()
        .map(|term| {
            let written = term_code(term)?;
            Ok(if is_other(term) {
                format!("({written})")
            } else {
                written
            })
        })
        .collect();
    Ok(written?.join(if is_all { " && " } else { " || " }))
}
