use super::scope::Scope;
use super::type_of::type_of;
use super::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayGuardWord};

/// Two numbers closer together than this are about the same.
const NEARNESS: &str = "0.001";

/// The code of `left is about right`, whose sides are written already: `distance` is how far apart
/// the language says they are. Fails when the left side is no number with fractions, since only
/// those are not told apart by `is`.
pub fn nearness(
    scope: &Scope,
    left: &HywayExpression,
    (distance, word): (&str, HywayGuardWord),
) -> Written {
    let type_name = type_of(scope, left)?;
    if type_name != type_names::NUMBER {
        let said = if type_name.is_empty() {
            "not one"
        } else {
            &type_name
        };
        return Err(refusal(format!(
            "hyway can say \"is about\" only of a number, and this is {said}"
        )));
    }
    let order = match word {
        HywayGuardWord::When => "<",
        HywayGuardWord::Unless => ">=",
    };
    Ok(format!("{distance} {order} {NEARNESS}"))
}

/// The right side of a difference, in parentheses when it is itself worked out of two numbers.
pub fn taken_side(right: &HywayExpression, code: String) -> String {
    if matches!(right, HywayExpression::Math { .. }) {
        format!("({code})")
    } else {
        code
    }
}
