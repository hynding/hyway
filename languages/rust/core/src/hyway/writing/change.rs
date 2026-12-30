use super::reference::reference;
use super::scope::Scope;
use super::type_of::type_of;
use super::{found, refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywaySentence, HywaySentenceKind};

/// What a change does to its field.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ChangeKind {
    /// Puts an item at the end of a list.
    Append,
    /// Adds to a number.
    Increase,
    /// Gives the field another value.
    Assign,
}

/// A change to a field of the state, checked and with its types worked out, as every writer takes
/// it.
#[derive(Debug)]
pub struct Change<'s> {
    pub kind: ChangeKind,
    pub field: &'s str,
    pub value: &'s HywayExpression,
    /// The type its value must have.
    pub type_name: String,
    /// Whether the field may also hold nothing while the value is one that is there.
    pub is_present: bool,
}

/// The type of the state's field called `field`.
fn changed_type(scope: &Scope, field: &str) -> Written {
    // What is changed is the state's field, also where an input of the same name hides it.
    let changed = scope.game.state.fields.iter().find(|f| f.name == field);
    if let Some(changed) = changed.filter(|_| scope.local(field).is_none()) {
        return Ok(changed.type_name.clone());
    }
    found(reference(scope, field), || format!("the name \"{field}\""))?;
    Err(refusal(format!(
        "hyway cannot change \"{field}\": it is not a field of the state"
    )))
}

/// Whether a value of the type `actual` may go where `expected` is taken; a type not known may, and
/// so may one that stands for any one type (`<item>`).
fn is_fitting(actual: &str, expected: &str) -> bool {
    actual.is_empty()
        || actual.starts_with('<')
        || actual == expected
        || (type_names::is_number(actual) && type_names::is_number(expected))
}

/// Refuses a value whose type is known and is not the one its field takes.
fn refuse_unfitting(sentence: &HywaySentence, actual: &str, expected: &str) -> Written<()> {
    if is_fitting(actual, expected) {
        return Ok(());
    }
    let text = &sentence.text;
    Err(refusal(format!(
        "hyway cannot write \"{text}\": the value is a {actual}, not a {expected}"
    )))
}

/// The kind of an addition to a field of the type `field_type`.
fn addition_kind(field: &str, field_type: &str) -> Written<ChangeKind> {
    if type_names::is_list(field_type) {
        Ok(ChangeKind::Append)
    } else if type_names::is_number(field_type) {
        Ok(ChangeKind::Increase)
    } else {
        Err(refusal(format!(
            "hyway cannot add to \"{field}\": it is a {field_type}, not a list or a number"
        )))
    }
}

/// The type a value of `value_type` is assigned as to a field of `field_type`: the field's own, or
/// that without its `or nothing` for a value that is there.
fn assigned_type(field_type: &str, value_type: &str) -> String {
    let is_whole = value_type == type_names::NOTHING || value_type == field_type;
    if is_whole {
        field_type.to_owned()
    } else {
        type_names::present(field_type).to_owned()
    }
}

/// The change an `add` or `set` sentence makes, for a writer; `None` for any other sentence. Fails
/// for a change to anything but a field of the state, for `add` to a field that is neither a list
/// nor a number, and for a value whose type is not the one the field takes.
pub fn change<'s>(scope: &Scope, sentence: &'s HywaySentence) -> Written<Option<Change<'s>>> {
    let (value, field, is_added) = match &sentence.kind {
        HywaySentenceKind::Add { value, field } => (value, field, true),
        HywaySentenceKind::Set { value, field } => (value, field, false),
        _ => return Ok(None),
    };
    let field_type = changed_type(scope, field)?;
    let (kind, type_name) = if is_added {
        let kind = addition_kind(field, &field_type)?;
        (kind, type_names::item(&field_type).to_owned())
    } else {
        let assigned = assigned_type(&field_type, &type_of(scope, value)?);
        (ChangeKind::Assign, assigned)
    };
    let actual = type_of(scope, value)?;
    let is_cleared = actual == type_names::NOTHING && type_names::is_optional(&type_name);
    if !is_cleared {
        refuse_unfitting(sentence, &actual, &type_name)?;
    }
    Ok(Some(Change {
        is_present: kind == ChangeKind::Assign && type_name != field_type,
        kind,
        field,
        value,
        type_name,
    }))
}
