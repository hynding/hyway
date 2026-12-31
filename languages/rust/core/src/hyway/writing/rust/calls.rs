use super::{
    is_collected, is_taking_iterator, snake_name, ExpressionWriter, LANGUAGE, LENGTH, NEW_STATE,
    SELF,
};
use crate::hyway::writing::bound_types::taken_types;
use crate::hyway::writing::call_inputs::{call_inputs, CallInput};
use crate::hyway::writing::filled_call::{filled_call, Filling};
use crate::hyway::writing::item_kinds::is_written_item;
use crate::hyway::writing::reference::field_type;
use crate::hyway::writing::stateless::is_stateless;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{found, Written};
use crate::hyway::{type_names, HywayCall, HywayExpression, HywayItem, HywayRule};
use HywayExpression as E;

/// What an export provides when it lends an item that a caller must copy to keep.
const LENT_ITEM: &str = "Option<&";

/// What a call's input is handed as: the hyway type its item expects, and the Rust number type.
#[derive(Debug, Clone, Copy)]
struct Expected<'e> {
    type_name: &'e str,
    wanted: &'e str,
}

/// The last item of a list that is made here, and so made once.
const LAST_OF_MADE: &str = ".into_iter().next_back().expect(\"the list has an item\")";

/// Calls: parts of a value, a game's own items and wrapped exports.
impl ExpressionWriter<'_, '_> {
    /// An item of a list, one of the game's own items as a method, or a wrapped export: its
    /// `called as` line with each input put in by name, or a plain call.
    pub(super) fn call(&self, call: &HywayCall) -> Written {
        if let Some(part) = self.part(&call.phrase, &call.inputs)? {
            return Ok(part);
        }
        let game = self.scope.game;
        let phrase = &call.phrase;
        let missing = || format!("the rust export of \"{phrase}\"");
        let item = found(game.items.get(phrase), missing)?;
        if !is_written_item(item) {
            return self.wrapped(item, call);
        }
        // Only the game's own methods, and those that start a new state, know its type as `Self`.
        let holder = if !is_stateless(game, item) {
            format!("{}.", self.state_name)
        } else if [SELF, NEW_STATE].contains(&self.state_name) {
            "Self::".to_owned()
        } else {
            format!("{}::", self.type_name(&game.state.phrase))
        };
        let values = self.inputs(phrase, &call.inputs, &call.rules)?.join(", ");
        Ok(format!("{holder}{}({values})", self.item_name(item)))
    }

    /// A call's inputs as code, each where the called item's input of the same place expects it.
    pub fn inputs(
        &self,
        phrase: &str,
        inputs: &[HywayExpression],
        rules: &[HywayRule],
    ) -> Written<Vec<String>> {
        let item = self.scope.game.items.get(phrase);
        let taken = self.numbers.taken(phrase);
        let types = taken_types(self.scope, phrase, (inputs, rules))?;
        call_inputs(item, inputs, rules)?
            .into_iter()
            .enumerate()
            .map(|(index, input)| {
                let expected = Expected {
                    type_name: types.get(index).map_or("", String::as_str),
                    wanted: taken.get(index).map_or("", String::as_str),
                };
                match input {
                    CallInput::Rule(rule) => self.rule(rule, expected.type_name),
                    CallInput::Value(value) => self.input(item, (index, value), expected),
                }
            })
            .collect()
    }

    /// One value handed to an item, as the input at its place.
    fn input(
        &self,
        item: Option<&HywayItem>,
        (index, value): (usize, &HywayExpression),
        expected: Expected,
    ) -> Written {
        if item.is_some_and(|item| is_taking_iterator(item, index)) {
            return self.iterator(value, expected.wanted);
        }
        let own = item.filter(|item| is_written_item(item));
        match own.and_then(|item| Some((item, item.inputs.get(index)?))) {
            None => self.handed(value, expected),
            // What one of the game's own items takes is kept by it, lent to it or copied.
            Some((item, input)) => {
                let type_name = &input.type_name;
                if self.ownership.is_kept(item, &input.name) {
                    return self.given(value, type_name, expected.wanted);
                }
                let wanted = expected.wanted;
                let handed = self.handed(value, Expected { type_name, wanted })?;
                Ok(if self.ownership.is_lent(item, input) {
                    self.ownership.borrowed(handed, value)
                } else {
                    handed
                })
            }
        }
    }

    /// A value handed to a call that expects it so.
    fn handed(&self, input: &HywayExpression, expected: Expected) -> Written {
        let Expected { type_name, wanted } = expected;
        match input {
            E::Call(call) if self.is_lent_to_change(type_name) => {
                Ok(format!("&mut {}", self.call(call)?))
            }
            E::Each { .. } | E::Those { .. } => {
                // A `those` keeps its items as they are, whatever is wanted.
                let wanted = if matches!(input, E::Each { .. }) {
                    wanted
                } else {
                    ""
                };
                let items = self.iterator(input, wanted)?;
                Ok(format!("{items}.collect::<Vec<_>>()"))
            }
            _ if is_collected(input) => self.receiver(input),
            _ if type_names::is_list(type_name) => self.fitted_list(input, wanted),
            _ => self.fitted(input, type_name, wanted),
        }
    }

    /// Whether Rust takes the type as a borrow it changes, as it does a source of randomness.
    fn is_lent_to_change(&self, type_name: &str) -> bool {
        let item = self.scope.game.items.get(type_name);
        let wrapped = item.and_then(|item| item.wraps.get(LANGUAGE));
        let written = wrapped.and_then(|wrapped| wrapped.written_as.as_ref());
        written.is_some_and(|written| written.starts_with("&mut "))
    }

    fn wrapped(&self, item: &HywayItem, call: &HywayCall) -> Written {
        let HywayCall {
            phrase,
            inputs,
            rules,
        } = call;
        let missing = || format!("the rust export of \"{phrase}\"");
        let wrapped = found(item.wraps.get(LANGUAGE), missing)?;
        let values = self.inputs(phrase, inputs, rules)?;
        let written = match &wrapped.called_as {
            None => format!("{}({})", wrapped.name, values.join(", ")),
            Some(called_as) => {
                let handed = call_inputs(Some(item), inputs, rules)?;
                let is_borrowed = |input: &CallInput| matches!(input, CallInput::Value(value) if self.ownership.is_borrowed(value));
                let fillings: Vec<_> = item
                    .inputs
                    .iter()
                    .zip(values.into_iter().zip(&handed))
                    .map(|(input, (value, handed))| Filling {
                        name: &input.name,
                        value,
                        is_borrowed: is_borrowed(handed),
                    })
                    .collect();
                filled_call(called_as, &fillings)
            }
        };
        // An export that lends its result gives a copy, so the value outlives what it was lent from.
        let provides = wrapped.provides.as_deref().unwrap_or("");
        Ok(if provides.starts_with(LENT_ITEM) {
            format!("{written}.copied()")
        } else {
            written
        })
    }

    /// `first of list` and `last of list`, `length of list` and a field; `None` for any other call.
    fn part(&self, phrase: &str, inputs: &[HywayExpression]) -> Written<Option<String>> {
        let [owner] = inputs else {
            return Ok(None);
        };
        if let (
            LENGTH,
            E::Those {
                name,
                list,
                condition,
            },
        ) = (phrase, owner)
        {
            return self.count(name, list, condition).map(Some);
        }
        let value = self.receiver(owner)?;
        let type_name = type_of(self.scope, owner)?;
        // A part of a list that may be nothing is nothing when it is, and when it has no such item.
        let is_optional = type_names::is_optional(&type_name);
        Ok(match phrase {
            "first" | "last" if is_optional => Some(format!(
                "{value}.and_then(|found| found.{phrase}().copied())"
            )),
            LENGTH if is_optional => Some(format!("{value}.map(|found| found.len())")),
            "first" => Some(format!("{value}[0]")),
            "last" if self.is_made(owner)? => Some(format!("{value}{LAST_OF_MADE}")),
            "last" => Some(format!("{value}[{value}.len() - 1]")),
            LENGTH => Some(format!("{value}.len()")),
            _ => field_type(self.scope, &type_name, phrase)
                .map(|_| format!("{value}.{}", snake_name(phrase))),
        })
    }
}
