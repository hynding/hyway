use std::cell::RefCell;
use std::collections::BTreeMap;

use super::{LANGUAGE, LENGTH};
use crate::hyway::writing::item_kinds::is_predicate;
use crate::hyway::writing::reference::{reference, Owner};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayCall, HywayExpression, HywayItem};
use HywayExpression as E;

/// What Rust's `len` gives, whatever the map keeps a count in.
const LENGTH_TYPE: &str = "usize";
const SIZE: &str = "size";

/// A whole number type: whether it is signed, and its width in bits; none for `size`, which is
/// neither wider nor narrower than any other.
#[derive(Debug, Clone, Copy)]
struct Whole {
    is_signed: bool,
    bits: Option<u32>,
}

fn whole(type_name: &str) -> Option<Whole> {
    let is_signed = type_name.starts_with('i');
    let width = type_name.strip_prefix(['i', 'u'])?;
    let bits = width.parse().ok();
    (width == SIZE || bits.is_some()).then_some(Whole { is_signed, bits })
}

/// Whether the type is a number with a fractional part, which Rust never reads whole digits as.
fn is_fractional(type_name: &str) -> bool {
    let width = type_name.strip_prefix('f');
    width.is_some_and(|width| width.parse::<u32>().is_ok())
}

/// Whether every `from` is a `to`, so that `to::from` turns one into the other.
fn is_lossless(from: Whole, to: Whole) -> bool {
    let is_wider = from.bits.zip(to.bits).is_some_and(|(from, to)| from < to);
    is_wider && (from.is_signed == to.is_signed || !from.is_signed)
}

/// The first type, or the second where the first is not known.
fn either(first: String, second: String) -> String {
    if first.is_empty() {
        second
    } else {
        first
    }
}

/// The two values a number comes of: the sides worked into one, or what is chosen between.
fn number_sides(expression: &HywayExpression) -> Option<[&HywayExpression; 2]> {
    match expression {
        E::Choose {
            chosen, otherwise, ..
        } => Some([chosen, otherwise]),
        E::Math { left, right, .. } | E::Pick { left, right, .. } => Some([left, right]),
        _ => None,
    }
}

/// Which Rust number type each value has, and how one is turned into another. A field, an input or
/// what an item provides has the type its language key gives (`rust: u32`), or the one the map
/// gives its hyway type; a name a sentence introduces has the type of its value. A type is "" where
/// it is not a number or is not known, as for a number written in digits.
#[derive(Debug)]
pub struct Numbers<'s, 'g> {
    scope: &'s Scope<'g>,
    /// The type of each name a sentence introduced.
    locals: RefCell<BTreeMap<String, String>>,
    /// The type of the items of each list a sentence introduced.
    local_items: RefCell<BTreeMap<String, String>>,
}

impl<'s, 'g> Numbers<'s, 'g> {
    pub fn new(scope: &'s Scope<'g>) -> Self {
        Self {
            scope,
            locals: RefCell::default(),
            local_items: RefCell::default(),
        }
    }

    /// Gives a name its value's type from here on; for a list, also that of its items.
    pub fn introduce(&self, name: &str, value: &HywayExpression) -> Written<()> {
        self.set_local(name, self.natural(value)?);
        if type_names::is_list(&type_of(self.scope, value)?) {
            self.set_local_items(name, self.item_type(value)?);
        }
        Ok(())
    }

    /// Gives the items of a name's list their type from here on.
    pub fn set_local_items(&self, name: &str, type_name: String) {
        let mut items = self.local_items.borrow_mut();
        items.insert(name.to_owned(), type_name);
    }

    pub fn set_local(&self, name: &str, type_name: String) {
        self.locals.borrow_mut().insert(name.to_owned(), type_name);
    }

    pub fn remove_local(&self, name: &str) {
        self.locals.borrow_mut().remove(name);
    }

    /// The number type a value of the hyway type `type_name` is kept in; `written` is its language
    /// key.
    pub fn kept(&self, type_name: &str, written: Option<&str>) -> String {
        self.kept_among(&self.scope.game.map.types, type_name, written)
    }

    #[expect(clippy::unused_self, reason = "reads as one question with `kept`")]
    fn kept_among(
        &self,
        types: &BTreeMap<String, String>,
        type_name: &str,
        written: Option<&str>,
    ) -> String {
        if let Some(written) = written.filter(|written| whole(written).is_some()) {
            return written.to_owned();
        }
        let present = type_names::present(type_name);
        if type_names::is_number(present) {
            types[present].clone()
        } else {
            String::new()
        }
    }

    /// The number type an export hands a rule, or expects of it.
    pub fn library_type(&self, type_name: &str) -> String {
        self.kept_among(&self.scope.game.library_types, type_name, None)
    }

    /// `kept` for what `item` holds, takes or provides: a wrapped one keeps the map's own types.
    fn item_kept(&self, item: &HywayItem, type_name: &str, written: Option<&str>) -> String {
        let types = if item.wraps.is_empty() {
            &self.scope.game.map.types
        } else {
            &self.scope.game.library_types
        };
        self.kept_among(types, type_name, written)
    }

    /// The number type of an expression as it is written with no conversion. Two sides of different
    /// types take the left side's.
    pub fn natural(&self, expression: &HywayExpression) -> Written {
        match expression {
            E::Name(name) => Ok(self.named(name)),
            E::Call(call) => self.called(call),
            E::Negate(value) => self.natural(value),
            _ => match number_sides(expression) {
                Some([left, right]) => Ok(either(self.natural(left)?, self.natural(right)?)),
                None => Ok(String::new()),
            },
        }
    }

    /// Whether the expression works numbers of different types into one, on any of its sides.
    pub fn is_mixed(&self, expression: &HywayExpression) -> Written<bool> {
        let Some([left, right]) = number_sides(expression) else {
            return Ok(false);
        };
        let types = [self.natural(left)?, self.natural(right)?];
        let is_known = types.iter().all(|type_name| !type_name.is_empty());
        Ok((is_known && types[0] != types[1]) || self.is_mixed(left)? || self.is_mixed(right)?)
    }

    /// The number type of the items of a list.
    pub fn item_type(&self, list: &HywayExpression) -> Written {
        match list {
            E::Range { from, to } => return Ok(either(self.natural(to)?, self.natural(from)?)),
            E::Each { name, list, value } => return self.each_type(name, list, value),
            E::Those { list, .. } => return self.item_type(list),
            E::Name(name) => {
                if let Some(items) = self.local_items.borrow().get(name) {
                    return Ok(items.clone());
                }
            }
            _ => {}
        }
        let type_name = type_of(self.scope, list)?;
        Ok(self.kept(type_names::item(&type_name), None))
    }

    /// The number type of the field called `name` of a shape.
    pub fn member(&self, owner: &HywayItem, name: &str) -> String {
        let field = owner.fields.iter().find(|field| field.name == name);
        field.map_or_else(String::new, |field| {
            let written = field.keys.get(LANGUAGE).map(String::as_str);
            self.item_kept(owner, &field.type_name, written)
        })
    }

    /// What an item provides to a caller.
    pub fn provided(&self, item: &HywayItem) -> String {
        if is_predicate(item) {
            return String::new();
        }
        let provides = item.provides.as_deref().unwrap_or("");
        let written = item.provided_as.get(LANGUAGE).map(String::as_str);
        self.item_kept(item, provides, written)
    }

    /// The number type each input of the item called `phrase` takes, in order; for an input that is
    /// a list, the type of its items.
    pub fn taken(&self, phrase: &str) -> Vec<String> {
        let Some(item) = self.scope.game.items.get(phrase) else {
            return Vec::new();
        };
        let taking = item.wraps.get(LANGUAGE).map(|wrapped| &wrapped.taking);
        let inputs = item.inputs.iter().map(|input| {
            let written = taking.and_then(|taking| taking.get(&input.name));
            let type_name = type_names::item(&input.type_name);
            self.item_kept(item, type_name, written.map(String::as_str))
        });
        inputs.collect()
    }

    /// The type of an `each`'s values, worked out while its name holds an item of its list.
    fn each_type(&self, name: &str, list: &HywayExpression, value: &HywayExpression) -> Written {
        let list_type = type_of(self.scope, list)?;
        let item = (name.to_owned(), type_names::item(&list_type).to_owned());
        self.scope.with_locals(&[item], || {
            self.set_local(name, self.item_type(list)?);
            let type_name = self.natural(value);
            self.remove_local(name);
            type_name
        })
    }

    fn named(&self, name: &str) -> String {
        let game = self.scope.game;
        let Some(reference) = reference(self.scope, name) else {
            let item = game.items.get(name);
            return item.map_or_else(String::new, |item| self.provided(item));
        };
        match reference.owner {
            Owner::Local => self.locals.borrow().get(name).cloned().unwrap_or_default(),
            Owner::Input => self.kept(&reference.type_name, None),
            Owner::State => self.member(&game.state, name),
            Owner::Options => self.member(&game.options, name),
        }
    }

    /// An item of a list, a field of a value, or what a called item provides.
    fn called(&self, call: &HywayCall) -> Written {
        let items = &self.scope.game.items;
        if let [owner] = call.inputs.as_slice() {
            match call.phrase.as_str() {
                "first" | "last" => return self.item_type(owner),
                LENGTH => return Ok(LENGTH_TYPE.to_owned()),
                _ => {}
            }
            let owner_type = type_of(self.scope, owner)?;
            let shape = items.get(type_names::present(&owner_type));
            let has_field = |shape: &&HywayItem| shape.fields.iter().any(|f| f.name == call.phrase);
            if let Some(shape) = shape.filter(has_field) {
                return Ok(self.member(shape, &call.phrase));
            }
        }
        let item = items.get(&call.phrase);
        Ok(item.map_or_else(String::new, |item| self.provided(item)))
    }
}

/// `value`, a `from`, as a `to`: with `from` where every value fits and `try_from` where one might
/// not. Unchanged when either type is not known or they are the same.
pub fn converted(value: String, from: &str, to: &str) -> Written {
    if from.is_empty() || to.is_empty() || from == to {
        return Ok(value);
    }
    let Some((source, target)) = whole(from).zip(whole(to)) else {
        return Err(refusal(format!(
            "hyway cannot turn {from} into {to} in rust yet"
        )));
    };
    if is_lossless(source, target) {
        return Ok(format!("{to}::from({value})"));
    }
    let article = if target.is_signed { "an" } else { "a" };
    Ok(format!(
        "{to}::try_from({value}).expect(\"the number fits in {article} {to}\")"
    ))
}

/// A number written in digits where a `wanted` is expected: one with a point has one in Rust too.
pub fn digits(text: &str, wanted: &str) -> String {
    let is_whole = text
        .trim_start_matches('-')
        .bytes()
        .all(|byte| byte.is_ascii_digit());
    if is_whole && is_fractional(wanted) {
        format!("{text}.0")
    } else {
        text.to_owned()
    }
}
