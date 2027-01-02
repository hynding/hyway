use super::expressions::inner_expressions;
use super::item_kinds::{is_constant, CHOICE};
use super::{refusal, Game, Written};
use crate::hyway::{HywayExpression, HywayItem};
use HywayExpression as E;

/// What a constant's value is checked against.
#[derive(Clone, Copy)]
pub struct ConstantPlace<'p> {
    pub game: &'p Game,
    pub phrase: &'p str,
    /// The constant itself and those after it, which it cannot read.
    pub later: &'p [&'p HywayItem],
}

impl ConstantPlace<'_> {
    /// Whether a name stands for the same value in every game: a word, or a constant written before.
    fn is_known(&self, name: &str) -> bool {
        let items = &self.game.items;
        let has_word = |item: &HywayItem| item.fields.iter().any(|word| word.name == name);
        let mut choices = items.iter().filter(|item| item.kind == CHOICE);
        if matches!(name, "yes" | "no" | "nothing") || choices.any(has_word) {
            return true;
        }
        let is_later = self.later.iter().any(|item| item.phrase == name);
        items.get(name).is_some_and(is_constant) && !is_later
    }

    /// Whether the expression is worked out of others, or a part of another: `x of middle`.
    fn is_worked(&self, expression: &HywayExpression) -> bool {
        match expression {
            E::Math { .. } | E::Negate(_) | E::Make { .. } => true,
            E::Call(call) => call.inputs.len() == 1 && self.game.items.get(&call.phrase).is_none(),
            _ => false,
        }
    }

    /// Fails for a constant's value that is not known before a game runs: one that reads anything
    /// but digits, words and the constants above it, or that calls a function.
    pub fn require(&self, value: &HywayExpression) -> Written<()> {
        let phrase = self.phrase;
        match value {
            E::Number(_) => Ok(()),
            E::Name(name) if self.is_known(name) => Ok(()),
            E::Name(name) => Err(refusal(format!(
                "hyway cannot find a constant called \"{name}\" above \"{phrase}\""
            ))),
            _ if self.is_worked(value) => inner_expressions(value)
                .into_iter()
                .try_for_each(|inner| self.require(inner)),
            _ => Err(refusal(format!(
                "hyway cannot write \"{phrase}\": a constant holds numbers, words, shapes and other constants"
            ))),
        }
    }
}
