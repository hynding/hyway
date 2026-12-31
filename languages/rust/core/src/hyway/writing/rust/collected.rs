use crate::hyway::HywayExpression;
use HywayExpression as E;

/// How the code of a list made item by item ends.
const COLLECTED: &str = ".collect()";

/// Whether the value is a list made item by item, whose code ends by collecting the items.
pub fn is_collected(value: &HywayExpression) -> bool {
    matches!(
        value,
        E::Each { .. }
            | E::Carried { .. }
            | E::Those { .. }
            | E::Without { .. }
            | E::Followed { .. }
    )
}

/// The code of a list made item by item, still to be collected.
pub fn uncollected(code: &str) -> &str {
    code.strip_suffix(COLLECTED).unwrap_or(code)
}
