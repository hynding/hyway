use crate::hyway::writing::math_side::{is_sum, MathSide};
use crate::hyway::writing::terms::compared;
use crate::hyway::{HywayExpression, HywayMathOperator as Operator};

/// The `code` of one side of a sum or product, in parentheses where it is worked out first
/// (`(a + b) * c`, `a - (b - c)`) and where Prettier puts them: around a product of another
/// operator (`(a * b) / c`) and a remainder inside a sum (`(a % b) + c`). A division rounded down
/// is a call, which holds its sides together by itself.
pub fn operand(code: String, side: MathSide) -> String {
    let HywayExpression::Math { operator, .. } = side.value else {
        return compared(code, side.value);
    };
    let is_plain_sum = is_sum(side.operator) && *operator != Operator::Modulo;
    let is_plain = *operator == Operator::DividedDownBy
        || (!side.is_alike_right(*operator) && (*operator == side.operator || is_plain_sum));
    if is_plain {
        code
    } else {
        format!("({code})")
    }
}
