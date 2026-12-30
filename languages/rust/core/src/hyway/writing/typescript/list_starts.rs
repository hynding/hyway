use std::collections::BTreeMap;

use super::ExpressionWriter;
use crate::hyway::writing::kept_parts::kept_parts;
use crate::hyway::writing::reference::{reference, Owner};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::is_joining_lists;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord, HywayListEnd};
use crate::patterns::naming_conventions::camel_case;
use HywayExpression as E;

/// The names of the scope's item that stand for the start of one of the state's lists.
pub fn list_starts(scope: &Scope) -> BTreeMap<String, String> {
    kept_parts(scope.item, |field| {
        reference(scope, field).is_some_and(|reference| {
            reference.owner == Owner::State && type_names::is_list(&reference.type_name)
        })
    })
}

fn length_name(name: &str) -> String {
    camel_case(&format!("{name} length"))
}

/// The start of a list, written without copying it: a name for the start of one of the state's
/// lists is only a length, and an item put before the start of a list is one copy.
impl ExpressionWriter<'_, '_> {
    /// The declaration of a name whose list is not made.
    pub(super) fn length_declaration(&self, name: &str, value: &HywayExpression) -> Written {
        let length = self.start_length(value)?;
        Ok(format!("const {} = {length};", length_name(name)))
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
                Ok(format!("{condition} ? {chosen} : {otherwise}"))
            }
            E::Without { list, .. } => Ok(format!("{} - 1", self.start_length(list)?)),
            _ => Ok(format!("{}.length", self.value(value, "")?)),
        }
    }

    /// The name a list goes by and the field it is the start of, when it is only a length.
    fn list_start<'e>(&self, list: &'e HywayExpression) -> Option<(&'e str, &str)> {
        let E::Name(name) = list else {
            return None;
        };
        Some((name, self.list_starts.get(name)?))
    }

    /// What holds for an `each` of the start of a list for which `is_found` does; `None` for a list
    /// that is no such start.
    pub(super) fn start_search(
        &self,
        list: &HywayExpression,
        is_found: &str,
    ) -> Written<Option<String>> {
        let Some((name, field)) = self.list_start(list) else {
            return Ok(None);
        };
        let (path, length) = (self.path(field)?, length_name(name));
        Ok(Some(format!(
            "{path}.some((each, index) => index < {length} && {is_found})"
        )))
    }

    /// An item or a list followed by a list; an item before the start of one is put there in one
    /// go.
    pub(super) fn followed(&self, first: &HywayExpression, rest: &HywayExpression) -> Written {
        let item = self.value(first, "")?;
        if is_joining_lists(self.scope, first, rest)? {
            return Ok(format!("[...{item}, ...{}]", self.value(rest, "")?));
        }
        if let Some((name, field)) = self.list_start(rest) {
            let (items, length) = (self.path(field)?, length_name(name));
            return Ok(format!("getPrependedItems({item}, {items}, {length})"));
        }
        if let E::Without { list, end } = rest {
            if *end == HywayListEnd::Last && matches!(**list, E::Name(_)) {
                let items = self.value(list, "")?;
                return Ok(format!(
                    "getPrependedItems({item}, {items}, {items}.length - 1)"
                ));
            }
        }
        if matches!(rest, E::None(_)) {
            return Ok(format!("[{item}]"));
        }
        Ok(format!("[{item}, ...{}]", self.value(rest, "")?))
    }
}
