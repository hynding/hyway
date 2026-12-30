use crate::hyway::HywayComparison;

/// The order that holds exactly when `order` does not: `<` for `>=`.
pub fn opposite_order(order: HywayComparison) -> HywayComparison {
    match order {
        HywayComparison::Less => HywayComparison::AtLeast,
        HywayComparison::AtMost => HywayComparison::More,
        HywayComparison::More => HywayComparison::AtMost,
        HywayComparison::AtLeast => HywayComparison::Less,
    }
}
