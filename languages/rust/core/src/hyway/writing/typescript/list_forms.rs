use super::expression_writer::body;
use super::ExpressionWriter;
use crate::hyway::writing::expressions::read_names;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord, HywayListEnd, HywayQuantity};
use crate::patterns::naming_conventions::camel_case;
use HywayExpression as E;

/// The forms that make a list, or look through one.
impl ExpressionWriter<'_, '_> {
    pub(super) fn list_form(&self, expression: &HywayExpression) -> Written {
        match expression {
            E::None(_) => Ok("[]".to_owned()),
            E::Without { list, end } => {
                let taken = match end {
                    HywayListEnd::First => "1",
                    HywayListEnd::Last => "0, -1",
                };
                Ok(format!("{}.slice({taken})", self.value(list, "")?))
            }
            E::Followed { first, rest } => self.followed(first, rest),
            E::Range { .. } => Err(Self::run_refusal("as the list of an \"each\"")),
            E::Each { name, list, value } => self.each(name, list, value),
            E::Those {
                name,
                list,
                condition,
            } => self.kept(name, list, (condition, "filter")),
            E::Search {
                quantity,
                name,
                list,
                condition,
            } => {
                let method = match quantity {
                    HywayQuantity::Any => "some",
                    HywayQuantity::Every => "every",
                };
                self.kept(name, list, (condition, method))
            }
            _ => self.event_form(expression),
        }
    }

    /// What the events of one kind carry, or the first of them.
    fn event_form(&self, expression: &HywayExpression) -> Written {
        // Its type is what refuses an event the game does not have, or a field that is not the event's.
        type_of(self.scope, expression)?;
        match expression {
            E::Carried { field, event, list } => {
                let (list, event, field) =
                    (self.value(list, "")?, camel_case(event), camel_case(field));
                Ok(format!(
                    "{list}.flatMap((event) => (event.type === \"{event}\" ? [event.{field}] : []))"
                ))
            }
            E::Found { event, list } => {
                let (list, event) = (self.value(list, "")?, camel_case(event));
                Ok(format!(
                    "{list}.find((event) => event.type === \"{event}\") ?? null"
                ))
            }
            _ => self.value(expression, ""),
        }
    }

    /// The name of a list's item and its type.
    fn item(&self, name: &str, list: &HywayExpression) -> Written<[(String, String); 1]> {
        let list_type = type_of(self.scope, list)?;
        Ok([(name.to_owned(), type_names::item(&list_type).to_owned())])
    }

    /// A list made from another with `map`, or from the whole numbers below a count with
    /// `getCountedItems`. The item's name holds its type while the value is written.
    fn each(&self, name: &str, list: &HywayExpression, value: &HywayExpression) -> Written {
        let item = self.item(name, list)?;
        let (path, made) = self.scope.with_locals(&item, || {
            Written::Ok((self.path(name)?, self.value(value, "")?))
        })?;
        let is_read = read_names(value).contains(&name);
        let taken = if is_read { path } else { String::new() };
        let made = body(value, made);
        if let E::Range { from, to } = list {
            return self.numbered((from, to), &taken, &made);
        }
        let list = self.value(list, "")?;
        Ok(format!("{list}.map(({taken}) => {made})"))
    }

    /// A list with what `made` makes of each whole number of a run, which `taken` names.
    fn numbered(
        &self,
        (from, to): (&HywayExpression, &HywayExpression),
        taken: &str,
        made: &str,
    ) -> Written {
        if !matches!(from, E::Number(text) if text == "0") {
            return Err(Self::run_refusal("from 0"));
        }
        let count = self.value(to, "")?;
        Ok(format!("getCountedItems({count}, ({taken}) => {made})"))
    }

    /// What the list's method makes of a condition, while the item's name holds its type. The
    /// whole numbers of a run are listed first.
    fn kept(
        &self,
        name: &str,
        list: &HywayExpression,
        (condition, method): (&HywayExpression, &str),
    ) -> Written {
        let item = self.item(name, list)?;
        let (path, held) = self.scope.with_locals(&item, || {
            let held = self.condition(condition, HywayGuardWord::When)?;
            Written::Ok((self.path(name)?, held))
        })?;
        let items = if let E::Range { from, to } = list {
            self.numbered((from, to), &path, &path)?
        } else {
            self.value(list, "")?
        };
        Ok(format!("{items}.{method}(({path}) => {held})"))
    }
}
