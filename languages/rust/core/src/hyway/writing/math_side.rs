use crate::hyway::{HywayExpression, HywayMathOperator as Operator};

/// One side of a sum or product.
#[derive(Clone, Copy)]
pub struct MathSide<'e> {
    /// What works the two sides into one.
    pub operator: Operator,
    pub value: &'e HywayExpression,
    pub is_right: bool,
}

pub fn is_sum(operator: Operator) -> bool {
    matches!(operator, Operator::Plus | Operator::Minus)
}

impl MathSide<'_> {
    /// Whether the side, itself worked out with `inner`, is a right one that binds no tighter than
    /// what it stands in, as in `a - (b - c)`: without parentheses the left ones go first.
    pub fn is_alike_right(&self, inner: Operator) -> bool {
        self.is_right && is_sum(inner) == is_sum(self.operator)
    }
}
