use super::item_kinds::CHOICE;
use super::scope::Scope;
use crate::hyway::{HywayExpression, HywayField};

/// The word of the choice called `type_name` that `expression` names; `None` when it names none.
pub fn choice_word<'g>(
    scope: &Scope<'g>,
    expression: &HywayExpression,
    type_name: &str,
) -> Option<&'g HywayField> {
    let HywayExpression::Name(name) = expression else {
        return None;
    };
    let choice = scope.game.items.get(type_name)?;
    let mut words = choice.fields.iter().filter(|_| choice.kind == CHOICE);
    words.find(|word| word.name == *name)
}
