use super::scope::Scope;
use super::type_of::type_of;
use super::Written;
use crate::hyway::{type_names, HywayExpression, HywayField};

/// Whose name a name is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Owner {
    /// One a sentence introduced.
    Local,
    /// One of the item's inputs.
    Input,
    /// A field of the state.
    State,
    /// A field of the options.
    Options,
}

/// What a name refers to and its type.
#[derive(Debug)]
pub struct Reference {
    pub owner: Owner,
    pub type_name: String,
}

fn field_named<'a>(fields: &'a [HywayField], name: &str) -> Option<&'a HywayField> {
    fields.iter().find(|field| field.name == name)
}

/// What `name` refers to in the scope: a name a sentence introduced first, then an input, then a
/// field of the state, then a field of the options.
pub fn reference(scope: &Scope, name: &str) -> Option<Reference> {
    let input = || {
        let mut inputs = scope.item.inputs.iter();
        let input = inputs.find(|input| input.name == name)?;
        Some((Owner::Input, input.type_name.clone()))
    };
    let field = |owner, fields| Some((owner, field_named(fields, name)?.type_name.clone()));
    let (owner, type_name) = scope
        .local(name)
        .map(|type_name| (Owner::Local, type_name))
        .or_else(input)
        .or_else(|| field(Owner::State, &scope.game.state.fields))
        .or_else(|| field(Owner::Options, &scope.game.options.fields))?;
    Some(Reference { owner, type_name })
}

/// The type of the field called `name` that a value of `type_name` has, which is what
/// `name of value` reads; `None` when the type has no such field.
pub fn field_type<'g>(scope: &Scope<'g>, type_name: &str, name: &str) -> Option<&'g str> {
    let owner = scope.game.items.get(type_names::present(type_name))?;
    field_named(&owner.fields, name).map(|field| field.type_name.as_str())
}

/// Whether the value is a name in scope, or a field of one, which costs nothing to write twice.
pub fn is_path(scope: &Scope, expression: &HywayExpression) -> Written<bool> {
    let call = match expression {
        HywayExpression::Name(name) => return Ok(reference(scope, name).is_some()),
        HywayExpression::Call(call) => call,
        _ => return Ok(false),
    };
    let [holder] = &call.inputs[..] else {
        return Ok(false);
    };
    let is_field = field_type(scope, &type_of(scope, holder)?, &call.phrase).is_some();
    Ok(is_field && is_path(scope, holder)?)
}
