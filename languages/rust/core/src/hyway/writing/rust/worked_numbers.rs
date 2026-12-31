use super::{operand, ExpressionWriter};
use crate::hyway::maps::mapped_operation;
use crate::hyway::writing::math_side::MathSide;
use crate::hyway::writing::terms::term;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayMathOperator, HywayPick};
use HywayExpression as E;

/// Numbers worked into one, each side as the Rust number type it is wanted in.
impl ExpressionWriter<'_, '_> {
    /// Two numbers worked into one `target`: a sum or product, a pick, or one chosen of the two.
    pub(super) fn worked(&self, expression: &HywayExpression, target: &str) -> Written {
        match expression {
            E::Math {
                operator,
                left,
                right,
            } => {
                let [a, b] = self.sides(expression, (left, right), target)?;
                let side = |(value, is_right)| MathSide {
                    operator: *operator,
                    value,
                    is_right,
                };
                let sides = [
                    operand(a, side((left, false))),
                    operand(b, side((right, true))),
                ];
                self.math(expression, *operator, &sides)
            }
            E::Pick { end, left, right } => {
                let [a, b] = self.sides(expression, (left, right), target)?;
                let a = term(a);
                let operation = match end {
                    HywayPick::Smaller => "smaller of {a} and {b}",
                    HywayPick::Larger => "larger of {a} and {b}",
                };
                let map = &self.scope.game.map;
                Ok(mapped_operation(map, operation, &[("a", &a), ("b", &b)]))
            }
            _ => self.chosen(expression, target),
        }
    }

    /// The sides of a sum, product or pick, each as a `target`; sides of one type stay in it.
    fn sides(
        &self,
        whole: &HywayExpression,
        (left, right): (&HywayExpression, &HywayExpression),
        target: &str,
    ) -> Written<[String; 2]> {
        let is_mixed = self.numbers.is_mixed(whole)?;
        let side = |side: &HywayExpression| {
            // Digits have no number type of their own, also where one of two is chosen.
            let is_fitted = is_mixed || self.numbers.natural(side)?.is_empty();
            self.fitted(side, "", if is_fitted { target } else { "" })
        };
        Ok([side(left)?, side(right)?])
    }

    /// Two numbers worked into one. Rust's `/` and `%` round toward zero, which is rounding down
    /// only where nothing is below zero, so only counts are divided down or taken modulo so far.
    fn math(
        &self,
        whole: &HywayExpression,
        operator: HywayMathOperator,
        [left, right]: &[String; 2],
    ) -> Written {
        let words = operator.words();
        if !matches!(
            operator,
            HywayMathOperator::DividedDownBy | HywayMathOperator::Modulo
        ) {
            return Ok(format!("{left} {words} {right}"));
        }
        if type_of(self.scope, whole)? != type_names::COUNT {
            return Err(refusal(format!(
                "hyway cannot write \"{words}\" in rust yet, but for two counts"
            )));
        }
        let operation = format!("{{a}} {words} {{b}}");
        let codes = [("a", left.as_str()), ("b", right.as_str())];
        Ok(mapped_operation(&self.scope.game.map, &operation, &codes))
    }
}
