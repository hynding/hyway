use super::ExpressionWriter;
use crate::hyway::maps::mapped_operation;
use crate::hyway::writing::empty_search::empty_search;
use crate::hyway::writing::joined_conditions::joined_conditions;
use crate::hyway::writing::nearness::{nearness, taken_side};
use crate::hyway::writing::state_operation::state_operation;
use crate::hyway::writing::terms::compared;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::written_order::written_order;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord};
use HywayExpression as E;

/// Conditions, true when they hold (`when`) or when they do not (`unless`).
impl<'g> ExpressionWriter<'_, 'g> {
    /// The condition as code.
    pub fn condition(&self, expression: &HywayExpression, word: HywayGuardWord) -> Written {
        let is_negated = word == HywayGuardWord::Unless;
        let not = if is_negated { "!" } else { "" };
        match expression {
            E::Is { left, right } => self.comparison(left, right, word),
            E::Compare {
                operator,
                left,
                right,
            } => {
                let (value, other) = (self.side(left, "")?, self.side(right, "")?);
                if let Some(order) = written_order(*operator, word) {
                    return Ok(format!("{value} {order} {other}"));
                }
                let distance = format!("Math.abs({value} - {})", taken_side(right, other));
                nearness(self.scope, left, (&distance, word))
            }
            E::Has { list, item } => Ok(format!("{not}{}", self.search(list, item)?)),
            E::Not(value) => self.condition(value, word.opposite()),
            E::Or(terms) | E::And(terms) => self.joined((expression, terms), word),
            _ if is_negated => Ok(format!("!{}", self.receiver(expression)?)),
            _ => self.value(expression, ""),
        }
    }

    /// One side of a comparison, where a hyway type is expected; "" expects none.
    fn side(&self, expression: &HywayExpression, type_name: &str) -> Written {
        Ok(compared(self.value(expression, type_name)?, expression))
    }

    /// The terms of an `and` or an `or`, joined.
    fn joined(
        &self,
        (whole, terms): (&HywayExpression, &[HywayExpression]),
        word: HywayGuardWord,
    ) -> Written {
        joined_conditions((whole, terms), word, |term, is_apart| {
            let written = self.condition(term, word)?;
            Ok(if is_apart {
                format!("({written})")
            } else {
                written
            })
        })
    }

    /// The export that tells two values of a type alike; `None` when `===` does.
    fn equality(&self, type_name: &str) -> Option<&'g str> {
        let item = self.scope.game.items.get(type_names::present(type_name))?;
        item.wraps.get("typescript")?.equal_by.as_deref()
    }

    fn search(&self, list: &HywayExpression, item: &HywayExpression) -> Written {
        let list_type = type_of(self.scope, list)?;
        let item_type = type_names::item(&list_type);
        let sought = self.value(item, item_type)?;
        let equality = self.equality(item_type);
        let is_found = equality.map_or_else(
            || format!("each === {sought}"),
            |equality| format!("{equality}(each, {sought})"),
        );
        if let Some(search) = self.start_search(list, &is_found)? {
            return Ok(search);
        }
        let items = self.receiver(list)?;
        Ok(if equality.is_some() {
            format!("{items}.some((each) => {is_found})")
        } else {
            format!("{items}.includes({sought})")
        })
    }

    fn comparison(
        &self,
        left: &HywayExpression,
        right: &HywayExpression,
        word: HywayGuardWord,
    ) -> Written {
        if let Some(search) = empty_search(left, right) {
            return self.condition(&search, word.opposite());
        }
        if let Some(operation) = state_operation(self.scope, right, word)? {
            let value = &*self.receiver(left)?;
            let codes = [("value", value), ("list", value)];
            return Ok(mapped_operation(&self.scope.game.map, operation, &codes));
        }
        let is_negated = word == HywayGuardWord::Unless;
        let types = [type_of(self.scope, left)?, type_of(self.scope, right)?];
        let sides = [self.side(left, "")?, self.side(right, &types[0])?];
        let [left, right] = &sides;
        let equality = self.equality(&types[0]);
        let is_same = equality.map_or_else(
            || format!("{left} === {right}"),
            |equality| format!("{equality}({left}, {right})"),
        );
        if let Some(present) = self.presence_check(&sides, &types) {
            let both = format!("{present} && {is_same}");
            return Ok(if is_negated {
                format!("!({both})")
            } else {
                both
            });
        }
        Ok(match equality {
            _ if !is_negated => is_same,
            None => format!("{left} !== {right}"),
            Some(_) => format!("!{is_same}"),
        })
    }

    /// The check that must hold first when only one side of a comparison may be nothing.
    fn presence_check(&self, sides: &[String; 2], types: &[String; 2]) -> Option<String> {
        let [is_left, is_right] = [0, 1].map(|side| type_names::is_optional(&types[side]));
        if types[1].is_empty() || is_left == is_right {
            return None;
        }
        let value = &sides[usize::from(is_right)];
        let operation = "{value} is not nothing";
        let map = &self.scope.game.map;
        Some(mapped_operation(map, operation, &[("value", value)]))
    }
}
