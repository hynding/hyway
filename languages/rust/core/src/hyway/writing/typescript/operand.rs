use crate::hyway::{HywayExpression, HywayMathOperator as Operator};

/// The `code` of one side of a sum or product, in parentheses where Prettier puts them: around a
/// product of another operator (`(a * b) / c`) and a remainder inside a sum (`(a % b) + c`). A
/// division rounded down is a call, which holds its sides together by itself.
pub fn operand(code: String, side: &HywayExpression, operator: Operator) -> String {
    let HywayExpression::Math {
        operator: inner, ..
    } = side
    else {
        return code;
    };
    let is_sum = matches!(operator, Operator::Plus | Operator::Minus);
    let is_plain = *inner == Operator::DividedDownBy
        || *inner == operator
        || (is_sum && *inner != Operator::Modulo);
    if is_plain {
        code
    } else {
        format!("({code})")
    }
}
