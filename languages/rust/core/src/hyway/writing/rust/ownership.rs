use std::cell::RefCell;
use std::collections::BTreeSet;

use super::{is_opaque_type, PLACED_ITEM};
use crate::hyway::writing::item_kinds::{is_creation, is_stateful};
use crate::hyway::writing::reference::{field_type, reference, Owner};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{
    type_names, HywayCall, HywayExpression, HywayInput, HywayItem, HywaySentenceKind as Kind,
};
use HywayExpression as E;

fn is_name(expression: &HywayExpression, name: &str) -> bool {
    matches!(expression, E::Name(other) if other == name)
}

/// What Rust code owns and what it borrows. A value that is copied bit by bit (a number, a choice,
/// a point) goes anywhere as it is. Any other (a list, a text, a shape that holds one) is borrowed
/// by the items that take it, and cloned where something keeps a value that stays where it was: in
/// the state, in another value or behind a borrow.
#[derive(Debug)]
pub struct Ownership<'s, 'g> {
    scope: &'s Scope<'g>,
    /// The names a sentence introduced for a value that stays in the list it is an item of.
    lent: RefCell<BTreeSet<String>>,
    /// The names that something after what is being written still reads.
    read_after: RefCell<BTreeSet<String>>,
}

impl<'s, 'g> Ownership<'s, 'g> {
    pub fn new(scope: &'s Scope<'g>) -> Self {
        Self {
            scope,
            lent: RefCell::default(),
            read_after: RefCell::default(),
        }
    }

    /// Takes the name as one lent a value from here on.
    pub fn lend(&self, name: &str) {
        self.lent.borrow_mut().insert(name.to_owned());
    }

    /// Takes the name as one lent nothing from here on.
    pub fn end_lending(&self, name: &str) {
        self.lent.borrow_mut().remove(name);
    }

    /// Whether the name a sentence introduced was lent its value.
    pub fn is_name_lent(&self, name: &str) -> bool {
        self.lent.borrow().contains(name)
    }

    /// What `write` writes while something after it still reads `names`, beside what is read after
    /// the whole it is a part of: a value one of them holds is then cloned rather than moved.
    pub fn with_read_after<T>(&self, names: &[&str], write: impl FnOnce() -> T) -> T {
        let outer = self.read_after.borrow().clone();
        let own = names.iter().map(|name| (*name).to_owned());
        self.read_after.borrow_mut().extend(own);
        let written = write();
        self.read_after.replace(outer);
        written
    }

    /// Whether a value of the type is copied bit by bit.
    pub fn is_copied(&self, type_name: &str) -> bool {
        let present = type_names::present(type_name);
        if type_names::is_list(present) || present == type_names::TEXT {
            return false;
        }
        let Some(item) = self.scope.game.items.get(present) else {
            return true;
        };
        let is_field_copied = |type_name: &str| type_name.is_empty() || self.is_copied(type_name);
        !is_opaque_type(item)
            && item.fields.iter().all(|field| {
                if field.fields.is_empty() {
                    is_field_copied(&field.type_name)
                } else {
                    field.fields.iter().all(|f| is_field_copied(&f.type_name))
                }
            })
    }

    /// Whether `item` takes its input as its own: a creation does, for a field of its new state.
    pub fn is_kept(&self, item: &HywayItem, name: &str) -> bool {
        let is_field = self.scope.game.state.fields.iter().any(|f| f.name == name);
        let sets = |kind: &Kind| matches!(kind, Kind::Set { field, .. } if field == name);
        if !is_creation(item) || !is_field || item.sentences.iter().any(|s| sets(&s.kind)) {
            return false;
        }
        // An item that begins with another creation keeps only what it hands on as it is.
        let start = item
            .sentences
            .iter()
            .find_map(|sentence| match &sentence.kind {
                Kind::Do { inputs, .. } => Some(inputs),
                _ => None,
            });
        start.is_none_or(|inputs| inputs.iter().any(|input| is_name(input, name)))
    }

    /// Whether one of the game's own items borrows what it takes as this input.
    pub fn is_lent(&self, item: &HywayItem, input: &HywayInput) -> bool {
        !self.is_copied(&input.type_name) && !self.is_kept(item, &input.name)
    }

    /// Whether the expression is an item of a list, or a field of a value, that stays as it is while
    /// the item is written, so that it is lent to a name of its own rather than cloned.
    pub fn is_lendable(&self, expression: &HywayExpression) -> Written<bool> {
        let E::Call(call) = expression else {
            return Ok(false);
        };
        let Some(holder) = call.inputs.first() else {
            return Ok(false);
        };
        let type_name = type_of(self.scope, expression)?;
        if self.is_copied(&type_name) {
            return Ok(false);
        }
        if call.phrase == PLACED_ITEM {
            return self.is_unchanging(holder);
        }
        let is_whole = self.is_part(call)? && !type_names::is_optional(&type_name);
        Ok(is_whole && self.is_unchanging(holder)? && !self.is_movable(holder))
    }

    /// Whether the value is a name's own, or a part of one, that a later sentence may move
    /// elsewhere.
    fn is_movable(&self, expression: &HywayExpression) -> bool {
        match expression {
            E::Call(call) => call.inputs.iter().any(|holder| self.is_movable(holder)),
            E::Name(name) => {
                let is_local = matches!(self.owner(name), Some(Owner::Local));
                is_local && !self.is_borrowed(expression) && self.is_held(name)
            }
            _ => false,
        }
    }

    /// Whether the name is one of this item's own and nothing after what is being written still
    /// needs what it holds, so that the value may be moved out of it.
    pub fn is_spent(&self, expression: &HywayExpression) -> Written<bool> {
        let E::Name(name) = expression else {
            return Ok(false);
        };
        let is_local = matches!(self.owner(name), Some(Owner::Local));
        Ok(is_local && !self.is_cloned(expression)?)
    }

    /// Whether the expression is an input or a name of this item's, the state of an item that does
    /// not change it, or a field of one of these.
    fn is_unchanging(&self, expression: &HywayExpression) -> Written<bool> {
        match expression {
            E::Call(call) => match call.inputs.first() {
                Some(holder) => Ok(self.is_part(call)? && self.is_unchanging(holder)?),
                None => Ok(false),
            },
            E::Name(name) => Ok(match self.owner(name) {
                Some(Owner::Local | Owner::Input) => true,
                Some(Owner::State) => !is_stateful(self.scope.item),
                _ => false,
            }),
            _ => Ok(false),
        }
    }

    fn owner(&self, name: &str) -> Option<Owner> {
        reference(self.scope, name).map(|reference| reference.owner)
    }

    /// Whether the expression is an input the item being written has borrowed, or a name lent a
    /// value.
    pub fn is_borrowed(&self, expression: &HywayExpression) -> bool {
        let E::Name(name) = expression else {
            return false;
        };
        let item = self.scope.item;
        match self.owner(name) {
            Some(Owner::Local) => self.is_name_lent(name),
            Some(Owner::Input) => {
                let input = item.inputs.iter().find(|input| input.name == *name);
                input.is_some_and(|input| self.is_lent(item, input))
            }
            _ => false,
        }
    }

    /// `code` as a borrow of the value it stands for.
    pub fn borrowed(&self, code: String, expression: &HywayExpression) -> String {
        if self.is_borrowed(expression) {
            code
        } else {
            format!("&{code}")
        }
    }

    /// Whether a value to keep must be cloned: what the expression stands for stays where it is.
    pub fn is_cloned(&self, expression: &HywayExpression) -> Written<bool> {
        let type_name = type_of(self.scope, expression)?;
        Ok(self.is_staying(expression)? && !self.is_copied(&type_name))
    }

    /// `code` as a value to keep: cloned when what it stands for stays where it is.
    pub fn owned(&self, code: String, expression: &HywayExpression) -> Written {
        if !self.is_cloned(expression)? {
            return Ok(code);
        }
        // A borrowed list is a slice, whose clone would be another borrow.
        let is_list = type_names::is_list(&type_of(self.scope, expression)?);
        Ok(if is_list && self.is_borrowed(expression) {
            format!("{code}.to_vec()")
        } else {
            format!("{code}.clone()")
        })
    }

    /// Whether the expression names a value held by the state, by another value or behind a borrow.
    fn is_staying(&self, expression: &HywayExpression) -> Written<bool> {
        match expression {
            E::Name(name) => Ok(self.is_held(name) || self.is_borrowed(expression)),
            E::Call(call) => Ok(call.phrase == PLACED_ITEM || self.is_part(call)?),
            _ => Ok(false),
        }
    }

    /// Whether something but this place needs what the name holds: the state, or a later line.
    fn is_held(&self, name: &str) -> bool {
        match self.owner(name) {
            Some(Owner::Input) => self.is_taken(name),
            Some(Owner::Local) => self.read_after.borrow().contains(name),
            Some(Owner::State | Owner::Options) => true,
            None => false,
        }
    }

    /// Whether the input goes to the field of its name in the state this item builds, whatever else
    /// is made of it. An item that begins with another creation hands the input on instead.
    fn is_taken(&self, name: &str) -> bool {
        let item = self.scope.item;
        let is_do = |kind: &Kind| matches!(kind, Kind::Do { .. });
        self.is_kept(item, name) && !item.sentences.iter().any(|s| is_do(&s.kind))
    }

    /// Whether the call takes the first or last item of a list, or a field of a value.
    fn is_part(&self, call: &HywayCall) -> Written<bool> {
        let [holder] = call.inputs.as_slice() else {
            return Ok(false);
        };
        let type_name = type_of(self.scope, holder)?;
        let is_end = ["first", "last"].contains(&call.phrase.as_str());
        let is_item = is_end && !type_names::is_optional(&type_name);
        Ok(is_item || field_type(self.scope, &type_name, &call.phrase).is_some())
    }
}
