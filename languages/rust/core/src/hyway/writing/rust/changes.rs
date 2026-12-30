use super::expression_writer::is_deque;
use super::{ExpressionWriter, ListItem, DEQUE, SELF};
use crate::hyway::writing::change::{Change, ChangeKind};
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayListEnd, HywayMathOperator as Operator};
use HywayExpression as E;

const CLONE: &str = ".clone()";

fn is_word(character: char) -> bool {
    character.is_ascii_alphanumeric() || character == '_'
}

/// Whether the code calls a method of the state, which borrows all of it.
fn is_calling_state(code: &str) -> bool {
    let member = format!("{SELF}.");
    code.match_indices(&member).any(|(start, _)| {
        let name = &code[start + member.len()..];
        let rest = name.trim_start_matches(is_word);
        !code[..start].ends_with(is_word) && rest.len() < name.len() && rest.starts_with('(')
    })
}

/// The changes an item makes to the state's fields.
impl ExpressionWriter<'_, '_> {
    /// The value a new state's field starts with; an empty list is its collection's own.
    pub(super) fn first_value(&self, change: &Change) -> Written {
        if matches!(change.value, E::None(_)) && self.is_field_deque(change.field) {
            return Ok(format!("{DEQUE}::new()"));
        }
        self.assigned(change)
    }

    /// The statements that change a field in place.
    pub(super) fn change_statements(&self, change: &Change) -> Written<Vec<String>> {
        let put = match change.value {
            E::Followed { first, rest } if self.is_field_deque(change.field) => {
                let item_type = type_names::item(&change.type_name);
                self.put_first(change.field, (first, rest), item_type)?
            }
            _ => None,
        };
        put.map_or_else(|| Ok(vec![self.change_statement(change)?]), Ok)
    }

    fn change_statement(&self, change: &Change) -> Written {
        let path = self.field_path(change.field);
        match change.kind {
            ChangeKind::Append => {
                let item = self.given(change.value, &change.type_name, "")?;
                let method = self.end_method(change.field, "push", HywayListEnd::Last)?;
                return Ok(format!("{path}.{method}({item});"));
            }
            ChangeKind::Increase => {
                let kept = self.kept_in(change);
                let value = self.fitted(change.value, &change.type_name, &kept)?;
                return Ok(format!("{path} += {value};"));
            }
            ChangeKind::Assign => {}
        }
        if let Some(changed) = self.changed_in_place(change, &path)? {
            return Ok(changed);
        }
        let given = self.assigned(change)?;
        // A list cloned over another reuses the room the other has.
        let cloned = given
            .strip_suffix(CLONE)
            .filter(|cloned| !cloned.is_empty());
        Ok(match cloned {
            Some(cloned) => format!("{path}.clone_from(&{cloned});"),
            None => format!("{path} = {given};"),
        })
    }

    /// A field set to itself less some of its items drops them, and a number set to itself worked
    /// with another is worked in place; `None` for any other change.
    fn changed_in_place(&self, change: &Change, path: &str) -> Written<Option<String>> {
        let is_own = |list: &HywayExpression| matches!(list, E::Name(name) if name == change.field);
        match change.value {
            E::Math {
                operator: operator @ (Operator::Plus | Operator::Minus | Operator::Times),
                left,
                right,
            } if matches!(**left, E::Name(_)) && self.value(left, "")? == path => {
                let kept = self.kept_in(change);
                let right = self.fitted(right, &change.type_name, &kept)?;
                Ok(Some(format!("{path} {}= {right};", operator.words())))
            }
            E::Without { list, end } if is_own(list) => {
                let method = self.end_method(change.field, "pop", *end)?;
                Ok(Some(format!("{path}.{method}();")))
            }
            E::Those {
                name,
                list,
                condition,
            } if is_own(list) => {
                let is_lent = true;
                let item = ListItem {
                    name,
                    list,
                    is_lent,
                };
                let (item, held) = self.test(item, condition)?;
                let taken = if self.is_list_copied(list)? {
                    format!("&{item}")
                } else {
                    item
                };
                let retained = format!("{path}.retain(|{taken}| {held});");
                Ok((!is_calling_state(&held)).then_some(retained))
            }
            _ => Ok(None),
        }
    }

    fn assigned(&self, change: &Change) -> Written {
        let kept = self.kept_in(change);
        let given = self.given(change.value, &change.type_name, &kept)?;
        Ok(if change.is_present {
            format!("Some({given})")
        } else {
            given
        })
    }

    /// The Rust number type the state keeps the changed field in.
    fn kept_in(&self, change: &Change) -> String {
        self.numbers.member(&self.scope.game.state, change.field)
    }

    fn is_field_deque(&self, field: &str) -> bool {
        is_deque(&self.scope.game.state, field)
    }

    /// How the field's collection adds or drops an item at one of its ends.
    fn end_method(&self, field: &str, verb: &str, end: HywayListEnd) -> Written {
        match (self.is_field_deque(field), end) {
            (true, HywayListEnd::First) => Ok(format!("{verb}_front")),
            (true, HywayListEnd::Last) => Ok(format!("{verb}_back")),
            (false, HywayListEnd::Last) => Ok(verb.to_owned()),
            (false, HywayListEnd::First) => Err(refusal(format!(
                "hyway cannot {verb} the first of \"{field}\" yet: it is not a deque"
            ))),
        }
    }
}
