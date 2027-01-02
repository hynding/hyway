use super::list_items::uncloned;
use super::number_types::{converted, is_fractional};
use super::{is_collected, snake_name, ExpressionWriter, ListItem, UNREAD};
use crate::hyway::writing::expressions::read_names;
use crate::hyway::writing::type_of::{carried_type, is_joining_lists, type_of};
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayGuardWord, HywayListEnd, HywayQuantity};
use crate::patterns::naming_conventions::pascal_case;
use HywayExpression as E;

/// The function that a closure over `item` only hands its item on to, which Clippy asks for in the
/// closure's place; `None` when it does more. `type_name` is the item's: a list or a text is lent
/// as a slice, which only a closure turns `&Vec<T>` and `&String` into.
fn handed_on<'c>(made: &'c str, item: &str, type_name: &str) -> Option<&'c str> {
    let (called, handed) = made.strip_suffix(')')?.split_once('(')?;
    let is_word = |text: &str| {
        !text.is_empty() && text.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
    };
    let is_sliced = type_names::is_list(type_name) || type_name == type_names::TEXT;
    (handed == item && !is_sliced && called.split("::").all(is_word)).then_some(called)
}

/// The lists made from other lists, as Rust iterators that are collected where the list is wanted.
impl ExpressionWriter<'_, '_> {
    pub(super) fn list_form(&self, expression: &HywayExpression) -> Written {
        match expression {
            E::None(_) => Ok("Vec::new()".to_owned()),
            E::Range { .. } => Err(refusal(
                "hyway cannot write \"up to\" yet, but as the list of an \"each\"",
            )),
            E::Search {
                quantity,
                name,
                list,
                condition,
            } => {
                let is_lent = !self.is_moved_out(list)?;
                let item = ListItem {
                    name,
                    list,
                    is_lent,
                };
                let (item, held) = self.test(item, condition)?;
                let method = match quantity {
                    HywayQuantity::Any => "any",
                    HywayQuantity::Every => "all",
                };
                Ok(format!("{}.{method}(|{item}| {held})", self.items(list)?))
            }
            E::Without { list, end } => Ok(format!("{}.collect()", self.shortened(list, *end)?)),
            E::Followed { first, rest } => self.followed(expression, (first, rest)),
            E::Carried { field, event, list } => {
                Ok(format!("{}.collect()", self.carried(field, event, list)?))
            }
            _ => Ok(format!("{}.collect()", self.iterator(expression, "")?)),
        }
    }

    /// A list of whole numbers made anew where a list of numbers with a fraction is expected, which
    /// `type_name` says; `None` for any other. Fails for the other way round.
    pub(super) fn turned_list(
        &self,
        list: &HywayExpression,
        type_name: &str,
    ) -> Written<Option<String>> {
        if !type_names::is_list(type_name) {
            return Ok(None);
        }
        let kept = self.numbers.item_type(list)?;
        let wanted = self.numbers.kept(type_names::item(type_name), None);
        let is_known = !kept.is_empty() && !wanted.is_empty();
        if !is_known || is_fractional(&kept) == is_fractional(&wanted) {
            return Ok(None);
        }
        Ok(Some(format!("{}.collect()", self.iterator(list, &wanted)?)))
    }

    /// The items of a list, as an iterator of `wanted` numbers if they are numbers.
    pub(super) fn iterator(&self, list: &HywayExpression, wanted: &str) -> Written {
        if let E::Each { name, list, value } = list {
            return self.each(name, (list, value), wanted);
        }
        let items = match list {
            E::Those {
                name,
                list,
                condition,
            } => self.those(name, list, condition)?,
            _ => self.items(list)?,
        };
        // A `those` handed on as it is wants no conversion, so its items' type is not asked for.
        if wanted.is_empty() {
            return Ok(items);
        }
        let item = converted("item".to_owned(), &self.numbers.item_type(list)?, wanted)?;
        Ok(if item == "item" {
            items
        } else {
            format!("{items}.map(|item| {item})")
        })
    }

    /// One value per item of a list or whole number of a run, each a `wanted` number if it is one.
    fn each(
        &self,
        name: &str,
        (list, value): (&HywayExpression, &HywayExpression),
        wanted: &str,
    ) -> Written {
        let is_lent = !self.is_moved_out(list)?;
        let item = ListItem {
            name,
            list,
            is_lent,
        };
        let (item, made) = self.with_item(item, || self.given(value, "", wanted))?;
        let items = self.items(list)?;
        let list_type = type_of(self.scope, list)?;
        let kind = type_names::item(&list_type);
        // Clippy asks for the function itself also where a closure only takes a list's length.
        let is_length = is_lent && type_names::is_list(kind) && made == format!("{item}.len()");
        let length = is_length.then_some("Vec::len");
        if let Some(called) = length.or_else(|| handed_on(&made, &item, kind)) {
            return Ok(format!("{items}.map({called})"));
        }
        let is_read = read_names(value).contains(&name);
        let taken = if is_read { &item } else { UNREAD };
        Ok(format!("{items}.map(|{taken}| {made})"))
    }

    /// What each event of one kind among those of a list carries as one of its fields.
    fn carried(&self, field: &str, event: &str, list: &HywayExpression) -> Written {
        let list_type = type_of(self.scope, list)?;
        let events = self.type_name(type_names::item(&list_type));
        let carried = carried_type(self.scope, &list_type, (field, event))?;
        let field = snake_name(field);
        let kept = if self.ownership.is_copied(&carried) {
            format!("*{field}")
        } else {
            format!("{field}.clone()")
        };
        let (items, event) = (self.receiver(list)?, pascal_case(event));
        Ok(format!(
            "{items}.iter().filter_map(|event| match event {{\n\
             {events}::{event} {{ {field}, .. }} => Some({kept}),\n\
             _ => None,\n\
             }})"
        ))
    }

    /// The items of a list, or whole numbers of a run, that a condition holds for.
    fn those(&self, name: &str, list: &HywayExpression, condition: &HywayExpression) -> Written {
        let item = ListItem {
            name,
            list,
            is_lent: true,
        };
        let (item, held) = self.test(item, condition)?;
        let is_copied = self.is_list_copied(list)?;
        let is_moved = self.is_moved_out(list)?;
        // `filter` lends each item: one that is copied or itself a borrow is taken from behind
        // that.
        let lent = if is_copied || !is_moved { "&" } else { "" };
        let kept = format!("{}.filter(|{lent}{item}| {held})", self.items(list)?);
        Ok(if is_copied || is_moved {
            kept
        } else {
            format!("{kept}.cloned()")
        })
    }

    /// How many items of a list a condition holds for, which are then not kept.
    pub(super) fn count(
        &self,
        name: &str,
        list: &HywayExpression,
        condition: &HywayExpression,
    ) -> Written {
        let items = self.those(name, list, condition)?;
        Ok(format!("{}.count()", uncloned(&items)))
    }

    /// A list less its first or its last item, still to be collected.
    fn shortened(&self, list: &HywayExpression, end: HywayListEnd) -> Written {
        if self.is_made(list)? {
            return match end {
                HywayListEnd::First => Ok(format!("{}.skip(1)", self.owned_items(list, list)?)),
                HywayListEnd::Last => Err(refusal(
                    "hyway cannot write \"without its last\" of a list that is made in the same line: name the list with `let` first",
                )),
            };
        }
        let items = self.value(list, "")?;
        let kept = match end {
            HywayListEnd::First => "skip(1)".to_owned(),
            HywayListEnd::Last => format!("take({items}.len() - 1)"),
        };
        let is_copied = self.is_list_copied(list)?;
        let taken = if is_copied { "copied" } else { "cloned" };
        Ok(format!("{items}.iter().{kept}.{taken}()"))
    }

    /// The name an item of a `those`, `any` or `every` goes by, and its condition.
    pub(super) fn test(
        &self,
        item: ListItem,
        condition: &HywayExpression,
    ) -> Written<(String, String)> {
        self.with_item(item, || self.condition(condition, HywayGuardWord::When))
    }

    /// An item followed by a list, or two lists one after the other: the two of `whole`.
    fn followed(
        &self,
        whole: &HywayExpression,
        (first, rest): (&HywayExpression, &HywayExpression),
    ) -> Written {
        if !is_joining_lists(self.scope, first, rest)? {
            let item = self.given(first, "", "")?;
            let items = if is_collected(rest) {
                self.owned_items(whole, rest)?
            } else {
                self.given(rest, "", "")?
            };
            return Ok(format!("std::iter::once({item}).chain({items}).collect()"));
        }
        // Clippy asks for a list itself where one is chained, as `chain` goes through it anyway.
        let is_whole = self.is_made(rest)? && !is_collected(rest);
        let chained = if is_whole || self.is_handed_over(whole, rest)? {
            self.value(rest, "")?
        } else {
            self.owned_items(whole, rest)?
        };
        let items = self.owned_items(whole, first)?;
        Ok(format!("{items}.chain({chained}).collect()"))
    }

    /// A list where one of `wanted` numbers is expected: a new list when its items are of another
    /// type.
    pub(super) fn fitted_list(&self, list: &HywayExpression, wanted: &str) -> Written {
        let kept = self.numbers.item_type(list)?;
        let items = self.value(list, "")?;
        let item = converted("item".to_owned(), &kept, wanted)?;
        Ok(if item == "item" {
            items
        } else {
            let items = self.receiver(list)?;
            format!("{items}.iter().map(|&item| {item}).collect::<Vec<_>>()")
        })
    }
}
