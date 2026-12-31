use crate::hyway::writing::math_side::{is_sum, MathSide};
use crate::hyway::writing::terms::{compared, term};
use crate::hyway::HywayExpression;

/// The `code` of one side of a sum or product, in parentheses only where it is worked out before
/// Rust would (`(a + b) * c`, `a - (b - c)`), as the compiler warns of any others.
pub fn operand(code: String, side: MathSide) -> String {
    let HywayExpression::Math { operator, .. } = side.value else {
        return compared(code, side.value);
    };
    let is_looser = is_sum(*operator) && !is_sum(side.operator);
    if is_looser || side.is_alike_right(*operator) {
        term(code)
    } else {
        code
    }
}
