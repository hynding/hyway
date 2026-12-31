use crate::hyway::{HywayComparison, HywayGuardWord};

/// How every language writes an order, or the one that holds exactly when it does not for `unless`
/// (`<` for `>=`); `None` for `is about`, which each language works out.
pub fn written_order(order: HywayComparison, word: HywayGuardWord) -> Option<&'static str> {
    let held = match (order, word) {
        (HywayComparison::About, _) => return None,
        (order, HywayGuardWord::When) => order,
        (HywayComparison::Less, HywayGuardWord::Unless) => HywayComparison::AtLeast,
        (HywayComparison::AtMost, HywayGuardWord::Unless) => HywayComparison::More,
        (HywayComparison::More, HywayGuardWord::Unless) => HywayComparison::AtMost,
        (HywayComparison::AtLeast, HywayGuardWord::Unless) => HywayComparison::Less,
    };
    Some(held.symbol())
}
