use super::{is_collected, uncollected, ExpressionWriter};
use crate::hyway::writing::drawing::is_drawing;
use crate::hyway::writing::expressions::read_names;
use crate::hyway::writing::item_kinds::is_constant;
use crate::hyway::writing::reference::reference;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression};
use HywayExpression as E;

/// How the items of a list that lends them become values to keep.
const CLONED: &str = ".cloned()";

/// The code of a list's items as they are lent, where it ends by cloning them.
pub(super) fn uncloned(code: &str) -> &str {
    code.strip_suffix(CLONED).unwrap_or(code)
}

/// The name an item of a list goes by while the list is gone through.
#[derive(Debug, Clone, Copy)]
pub(super) struct ListItem<'e> {
    pub name: &'e str,
    pub list: &'e HywayExpression,
    /// Whether the name is lent the item, unless the item is copied.
    pub is_lent: bool,
}

/// The items of a list one after another: moved out of a list made here, copied or lent from one
/// that stays.
impl ExpressionWriter<'_, '_> {
    /// Whether the list is made anew where it stands, so that its items may be moved out of it.
    pub(super) fn is_made(&self, list: &HywayExpression) -> Written<bool> {
        Ok(match list {
            E::Call(_) => !self.ownership.is_cloned(list)?,
            // A call that hands nothing over is only a name.
            E::Name(name) => {
                let item = self.scope.game.items.get(name);
                reference(self.scope, name).is_none() && item.is_some_and(|item| !is_constant(item))
            }
            _ => is_collected(list),
        })
    }

    fn is_flowing(&self, list: &HywayExpression) -> bool {
        matches!(list, E::Name(name) if self.flowing.contains(name.as_str()))
    }

    /// Whether going through the list takes its items out of it, rather than lend or copy them.
    pub(super) fn is_moved_out(&self, list: &HywayExpression) -> Written<bool> {
        Ok(!self.is_lending(list)? && (self.is_flowing(list) || self.is_made(list)?))
    }

    /// Whether the list is a `those` that hands on what the list it goes through lends it.
    fn is_lending(&self, list: &HywayExpression) -> Written<bool> {
        let E::Those { list: gone, .. } = list else {
            return Ok(false);
        };
        let is_kept = is_drawing(self.scope, list) || self.is_list_copied(list)?;
        Ok(!is_kept && !self.is_moved_out(gone)?)
    }

    /// Whether the list is a name's own and nothing but this place in `whole` still reads it.
    pub(super) fn is_handed_over(
        &self,
        whole: &HywayExpression,
        list: &HywayExpression,
    ) -> Written<bool> {
        let E::Name(name) = list else {
            return Ok(false);
        };
        let read = read_names(whole);
        let is_read_once = read.iter().filter(|other| *other == name).count() == 1;
        Ok(is_read_once && !self.is_flowing(list) && self.ownership.is_spent(list)?)
    }

    /// The items of a list as values to keep: copied or cloned from a list that stays.
    pub(super) fn owned_items(&self, whole: &HywayExpression, list: &HywayExpression) -> Written {
        if self.is_handed_over(whole, list)? {
            return Ok(format!("{}.into_iter()", self.value(list, "")?));
        }
        let items = self.items(list)?;
        Ok(if self.is_list_copied(list)? || self.is_moved_out(list)? {
            items
        } else {
            format!("{items}.cloned()")
        })
    }

    /// The items of a list one by one, or the whole numbers of a run.
    pub(super) fn items(&self, list: &HywayExpression) -> Written {
        if let E::Range { from, to } = list {
            let (from, to) = (self.value(from, "")?, self.value(to, "")?);
            return Ok(format!("({from}..{to})"));
        }
        if self.is_flowing(list) {
            return self.value(list, "");
        }
        // What draws at random is made as a whole first, so that it draws in the order it is
        // written.
        if is_collected(list) && !is_drawing(self.scope, list) {
            let code = self.value(list, "")?;
            let items = uncollected(&code);
            let is_lending = self.is_lending(list)?;
            return Ok(if is_lending { uncloned(items) } else { items }.to_owned());
        }
        let code = self.receiver(list)?;
        Ok(if self.is_made(list)? {
            format!("{code}.into_iter()")
        } else if self.is_list_copied(list)? {
            format!("{code}.iter().copied()")
        } else {
            format!("{code}.iter()")
        })
    }

    /// The name of a list's item and what `write` writes while that name holds the item's type.
    pub(super) fn with_item<T>(
        &self,
        item: ListItem,
        write: impl FnOnce() -> Written<T>,
    ) -> Written<(String, T)> {
        let ListItem {
            name,
            list,
            is_lent,
        } = item;
        let list_type = type_of(self.scope, list)?;
        let local = (name.to_owned(), type_names::item(&list_type).to_owned());
        self.numbers.set_local(name, self.numbers.item_type(list)?);
        if is_lent && !self.is_list_copied(list)? {
            self.ownership.lend(name);
        }
        let written = self
            .scope
            .with_locals(&[local], || Ok((self.path(name)?, write()?)));
        self.numbers.remove_local(name);
        self.ownership.end_lending(name);
        written
    }

    /// Whether the items of the list are copied as it is gone through; others are lent.
    pub(super) fn is_list_copied(&self, list: &HywayExpression) -> Written<bool> {
        let list_type = type_of(self.scope, list)?;
        Ok(self.ownership.is_copied(type_names::item(&list_type)))
    }
}
