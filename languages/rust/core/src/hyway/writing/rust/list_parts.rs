use super::{snake_name, ExpressionWriter};
use crate::hyway::writing::terms::term;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord, HywayListEnd};
use HywayExpression as E;

fn length_name(name: &str) -> String {
    format!("{}_length", snake_name(name))
}

/// The start of one of the state's deques, written without copying it: a name for it is only a
/// length.
impl ExpressionWriter<'_, '_> {
    /// The declaration of a name whose list is not made; `None` for a name that is given its value.
    pub(super) fn unmade(&self, name: &str, value: &HywayExpression) -> Written<Option<String>> {
        if self.flowing.contains(name) {
            let items = self.iterator(value, "")?;
            return Ok(Some(format!("let {} = {items};", snake_name(name))));
        }
        if self.list_starts.contains_key(name) {
            let length = self.start_length(value)?;
            return Ok(Some(format!("let {} = {length};", length_name(name))));
        }
        Ok(None)
    }

    /// Whether a list holds an item.
    pub(super) fn search(&self, list: &HywayExpression, item: &HywayExpression) -> Written {
        let list_type = type_of(self.scope, list)?;
        let searched = term(self.value(item, type_names::item(&list_type))?);
        if let E::Name(name) = list {
            if let Some(field) = self.list_starts.get(name) {
                let (path, length) = (self.path(field)?, length_name(name));
                return Ok(format!(
                    "{path}.range(..{length}).any(|each| *each == {searched})"
                ));
            }
        }
        Ok(format!("{}.contains(&{searched})", self.receiver(list)?))
    }

    /// The field called `field` set to an item, `first`, followed by what it held, or by the start
    /// of it: the statements that change it in place. `None` for any other list after the item.
    pub(super) fn put_first(
        &self,
        field: &str,
        (first, rest): (&HywayExpression, &HywayExpression),
        item_type: &str,
    ) -> Written<Option<Vec<String>>> {
        let path = self.path(field)?;
        let pushed = format!("{path}.push_front({});", self.given(first, item_type, "")?);
        let is_field = |list: &HywayExpression| matches!(list, E::Name(name) if name == field);
        Ok(match rest {
            E::Name(name) if self.list_starts.get(name).is_some_and(|f| f == field) => {
                let truncated = format!("{path}.truncate({});", length_name(name));
                Some(vec![truncated, pushed])
            }
            // The item may be read from the end that is dropped, so it is dropped last.
            E::Without {
                list,
                end: HywayListEnd::Last,
            } if is_field(list) => Some(vec![pushed, format!("{path}.pop_back();")]),
            _ => is_field(rest).then(|| vec![pushed]),
        })
    }

    /// How many items of its field a value from the start of one holds.
    fn start_length(&self, value: &HywayExpression) -> Written {
        match value {
            E::Choose {
                condition,
                chosen,
                otherwise,
            } => {
                let condition = self.condition(condition, HywayGuardWord::When)?;
                let chosen = self.start_length(chosen)?;
                let otherwise = self.start_length(otherwise)?;
                Ok(format!(
                    "if {condition} {{ {chosen} }} else {{ {otherwise} }}"
                ))
            }
            E::Without { list, .. } => Ok(format!("{} - 1", self.start_length(list)?)),
            _ => Ok(format!("{}.len()", self.value(value, "")?)),
        }
    }
}
