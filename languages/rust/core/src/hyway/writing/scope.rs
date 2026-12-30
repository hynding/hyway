use std::cell::RefCell;
use std::collections::BTreeMap;

use super::item_kinds::is_written_kind;
use super::{found, refusal, Game, Written};
use crate::hyway::{type_names, HywayItem};

/// What a writer needs to write one item: the item, the game it is of, and the type of each name
/// the item's sentences have introduced so far, which a writer fills as it goes.
#[derive(Debug)]
pub struct Scope<'g> {
    pub item: &'g HywayItem,
    pub game: &'g Game,
    locals: RefCell<BTreeMap<String, String>>,
}

impl<'g> Scope<'g> {
    /// The scope of the game as a whole, for naming its types and items where no item is being
    /// written.
    pub fn of_game(game: &'g Game) -> Self {
        Self::new(game, &game.state)
    }

    /// The scope for writing the game's item called `phrase`. Fails when the item is missing, when
    /// it is not one that gives a state or a value, or when it takes a rule, which only a wrapped
    /// export can so far: a writer of items can write no other.
    pub fn of_item(game: &'g Game, phrase: &str) -> Written<Self> {
        let item = found(game.items.get(phrase), || {
            format!("an item called \"{phrase}\"")
        })?;
        let is_taking_rule = item
            .inputs
            .iter()
            .any(|input| type_names::is_rule(&input.type_name));
        if !is_written_kind(item) || is_taking_rule {
            return Err(refusal(format!("hyway cannot write \"{phrase}\" yet")));
        }
        Ok(Self::new(game, item))
    }

    /// The scope for writing `item`, whether or not the game has it.
    pub fn new(game: &'g Game, item: &'g HywayItem) -> Self {
        Self {
            item,
            game,
            locals: RefCell::default(),
        }
    }

    /// The type of the name a sentence introduced.
    pub fn local(&self, name: &str) -> Option<String> {
        self.locals.borrow().get(name).cloned()
    }

    /// Gives a name its type from here on.
    pub fn set_local(&self, name: &str, type_name: &str) {
        let mut locals = self.locals.borrow_mut();
        locals.insert(name.to_owned(), type_name.to_owned());
    }

    /// Takes a name out of the scope.
    pub fn remove_local(&self, name: &str) {
        self.locals.borrow_mut().remove(name);
    }

    /// What `read` gives while each of `names` holds the type beside it; after it, each name holds
    /// what it held before, or is gone.
    pub fn with_locals<T>(&self, names: &[(String, String)], read: impl FnOnce() -> T) -> T {
        let before: Vec<_> = names.iter().map(|(name, _)| self.local(name)).collect();
        for (name, type_name) in names {
            self.set_local(name, type_name);
        }
        let result = read();
        for ((name, _), held) in names.iter().zip(before) {
            match held {
                Some(type_name) => self.set_local(name, &type_name),
                None => self.remove_local(name),
            }
        }
        result
    }
}
