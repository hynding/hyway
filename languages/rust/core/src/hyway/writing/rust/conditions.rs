use super::worked_numbers::is_one_term;
use super::ExpressionWriter;
use crate::hyway::maps::mapped_operation;
use crate::hyway::writing::choice_word::choice_word;
use crate::hyway::writing::joined_conditions::joined_conditions;
use crate::hyway::writing::nearness::{nearness, taken_side};
use crate::hyway::writing::state_operation::state_operation;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::written_order::written_order;
use crate::hyway::writing::Written;
use crate::hyway::{
    type_names, HywayComparison as Order, HywayExpression, HywayGuardWord,
    HywayMathOperator as Operator,
};
use HywayExpression as E;

/// The number a count is a multiple of another when their `modulo` is.
const NO_REST: &str = "0";

/// One comparison of two values.
type Sides<'e> = (&'e HywayExpression, &'e HywayExpression);

/// Two orders of the same value, as the ends of a range it may be inside of: each with the value's
/// other side.
struct Ends<'e> {
    value: &'e HywayExpression,
    orders: [(Order, &'e HywayExpression); 2],
}

/// The ends two terms that compare one value give; `None` for any other terms.
fn ends(terms: &[HywayExpression]) -> Option<Ends<'_>> {
    let [E::Compare {
        operator: first,
        left: value,
        right: from,
    }, E::Compare {
        operator: second,
        left: other,
        right: to,
    }] = terms
    else {
        return None;
    };
    (value == other).then_some(Ends {
        value,
        orders: [(*first, &**from), (*second, &**to)],
    })
}

fn opposite_word(word: HywayGuardWord) -> HywayGuardWord {
    match word {
        HywayGuardWord::When => HywayGuardWord::Unless,
        HywayGuardWord::Unless => HywayGuardWord::When,
    }
}

/// Conditions, true when they hold (`when`) or when they do not (`unless`).
impl ExpressionWriter<'_, '_> {
    /// The condition as code.
    pub fn condition(&self, expression: &HywayExpression, word: HywayGuardWord) -> Written {
        let is_negated = word == HywayGuardWord::Unless;
        let not = if is_negated { "!" } else { "" };
        match expression {
            E::Is { left, right } => self.comparison((left, right), word),
            E::Compare {
                operator,
                left,
                right,
            } => {
                let value = self.fitted(left, "", "")?;
                let other = self.right_side((left, right), "")?;
                if let Some(order) = written_order(*operator, word) {
                    return Ok(format!("{value} {order} {other}"));
                }
                let distance = format!("({value} - {}).abs()", taken_side(right, other));
                nearness(self.scope, left, (&distance, word))
            }
            E::Has { list, item } => Ok(format!("{not}{}", self.search(list, item)?)),
            E::Not(value) => self.condition(value, opposite_word(word)),
            E::And(terms) => match self.between(terms, word)? {
                Some(range) => Ok(range),
                None => self.joined((expression, terms), word),
            },
            E::Or(terms) => match self.outside(terms, word)? {
                Some(range) => Ok(range),
                None => self.any_of((expression, terms), word),
            },
            _ => Ok(format!("{not}{}", self.fitted(expression, "", "")?)),
        }
    }

    /// The right side of a comparison, as the Rust number type its left side is kept in.
    fn right_side(&self, (left, right): Sides, type_name: &str) -> Written {
        self.fitted(right, type_name, &self.numbers.natural(left)?)
    }

    /// A value inside the range from one end to the other, or outside it.
    fn range(&self, ends: &Ends, dots: &str, is_inside: impl Fn() -> bool) -> Written {
        let [(_, from), (_, to)] = ends.orders;
        let from = self.right_side((ends.value, from), "")?;
        let to = self.right_side((ends.value, to), "")?;
        let not = if is_inside() { "" } else { "!" };
        let value = self.fitted(ends.value, "", "")?;
        Ok(format!("{not}({from}{dots}{to}).contains(&{value})"))
    }

    /// `a < low or a > high` as the range `a` is outside of; `None` for any other `or`.
    fn outside(&self, terms: &[HywayExpression], word: HywayGuardWord) -> Written<Option<String>> {
        let is_outside = |ends: &Ends| matches!(ends.orders, [(Order::Less, _), (Order::More, _)]);
        let Some(ends) = ends(terms).filter(is_outside) else {
            return Ok(None);
        };
        let range = self.range(&ends, "..=", || word == HywayGuardWord::Unless)?;
        Ok(Some(range))
    }

    /// `a >= low and a <= high`, or `a < high`, as the range `a` is inside of; `None` for any other
    /// `and`.
    fn between(&self, terms: &[HywayExpression], word: HywayGuardWord) -> Written<Option<String>> {
        let Some(ends) = ends(terms) else {
            return Ok(None);
        };
        let dots = match ends.orders {
            [(Order::AtLeast, _), (Order::AtMost, _)] => "..=",
            [(Order::AtLeast, _), (Order::Less, _)] => "..",
            _ => return Ok(None),
        };
        let range = self.range(&ends, dots, || word == HywayGuardWord::When)?;
        Ok(Some(range))
    }

    /// The terms of an `and` or an `or`, joined.
    fn joined(
        &self,
        (whole, terms): (&HywayExpression, &[HywayExpression]),
        word: HywayGuardWord,
    ) -> Written {
        joined_conditions((whole, terms), word, |term| self.condition(term, word))
    }

    /// Several words of one choice for one value are a `matches!`; anything else is joined.
    fn any_of(
        &self,
        (whole, terms): (&HywayExpression, &[HywayExpression]),
        word: HywayGuardWord,
    ) -> Written {
        let Some(E::Is { left: subject, .. }) = terms.first() else {
            return self.joined((whole, terms), word);
        };
        let type_name = type_of(self.scope, subject)?;
        let mut words = Vec::with_capacity(terms.len());
        for term in terms {
            match term {
                E::Is { left, right }
                    if left == subject && choice_word(self.scope, right, &type_name).is_some() =>
                {
                    words.push(self.fitted(right, &type_name, "")?);
                }
                _ => return self.joined((whole, terms), word),
            }
        }
        let not = match word {
            HywayGuardWord::When => "",
            HywayGuardWord::Unless => "!",
        };
        let value = self.condition(subject, HywayGuardWord::When)?;
        Ok(format!("{not}matches!({value}, {})", words.join(" | ")))
    }

    /// `a modulo b is 0` as Rust asks it of a number that is never below zero, which Clippy wants;
    /// `None` for any other comparison.
    fn multiple(&self, (rest, none): Sides, word: HywayGuardWord) -> Written<Option<String>> {
        let E::Math {
            operator: Operator::Modulo,
            left,
            right,
        } = rest
        else {
            return Ok(None);
        };
        let kept = self.numbers.natural(left)?;
        if !matches!(none, E::Number(text) if text == NO_REST) || !kept.starts_with('u') {
            return Ok(None);
        }
        let value = self.fitted(left, "", "")?;
        let value = if is_one_term(&value) {
            value
        } else {
            format!("({value})")
        };
        let not = match word {
            HywayGuardWord::When => "",
            HywayGuardWord::Unless => "!",
        };
        let divisor = self.fitted(right, "", &kept)?;
        Ok(Some(format!("{not}{value}.is_multiple_of({divisor})")))
    }

    /// Two values compared; when only one side may be nothing, the other is wrapped to meet it.
    fn comparison(&self, (left, right): Sides, word: HywayGuardWord) -> Written {
        if let Some(operation) = state_operation(self.scope, right, word)? {
            let value = &*self.fitted(left, "", "")?;
            let codes = [("value", value), ("list", value)];
            return Ok(mapped_operation(&self.scope.game.map, operation, &codes));
        }
        if let Some(multiple) = self.multiple((left, right), word)? {
            return Ok(multiple);
        }
        let operator = match word {
            HywayGuardWord::When => "==",
            HywayGuardWord::Unless => "!=",
        };
        let left_type = type_of(self.scope, left)?;
        let right_type = type_of(self.scope, right)?;
        let value = self.fitted(left, "", "")?;
        let other = self.right_side((left, right), &left_type)?;
        let is_optional = [&left_type, &right_type].map(|t| type_names::is_optional(t));
        Ok(match is_optional {
            [true, false] => format!("{value} {operator} Some({other})"),
            [false, true] => format!("{other} {operator} Some({value})"),
            _ => format!("{value} {operator} {other}"),
        })
    }
}
