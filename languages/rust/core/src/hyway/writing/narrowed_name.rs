use super::item_kinds::is_stateful;
use super::reference::{reference, Owner};
use super::scope::Scope;
use super::sentences::{is_guarded_leaving, is_leaving_block};
use crate::hyway::{
    type_names, HywayExpression, HywayGuardWord, HywaySentence, HywaySentenceKind as Kind,
};
use HywayExpression as E;

/// The name a condition says is nothing (`name is nothing`).
fn missing_name(condition: &HywayExpression) -> Option<&str> {
    let E::Is { left, right } = condition else {
        return None;
    };
    match (&**left, &**right) {
        (E::Name(name), E::Name(word)) if word == type_names::NOTHING => Some(name),
        _ => None,
    }
}

/// The names a sentence introduced that may be nothing and are not while `condition` holds
/// (`name is not nothing`, alone or beside others), with the types they then have.
pub fn present_names(scope: &Scope, condition: &HywayExpression) -> Vec<(String, String)> {
    let terms = match condition {
        E::And(terms) => terms.as_slice(),
        _ => std::slice::from_ref(condition),
    };
    let names = terms.iter().filter_map(|term| match term {
        E::Not(value) => missing_name(value),
        _ => None,
    });
    names
        .filter_map(|name| {
            let type_name = scope.local(name)?;
            type_names::is_optional(&type_name)
                .then(|| (name.to_owned(), type_names::present(&type_name).to_owned()))
        })
        .collect()
}

/// The condition under which the sentence always leaves the item; `None` when it has none.
fn leaving_condition(sentence: &HywaySentence) -> Option<&HywayExpression> {
    if let Kind::When(branches) = &sentence.kind {
        let [branch] = branches.as_slice() else {
            return None;
        };
        let condition = branch.condition.as_ref();
        return condition.filter(|_| is_leaving_block(&branch.sentences));
    }
    let guard = sentence.guard.as_ref()?;
    let is_left = is_guarded_leaving(sentence) && guard.word == HywayGuardWord::When;
    is_left.then_some(&guard.condition)
}

/// The name what follows a sentence can only be reached with: the sentence leaves the item when the
/// name is nothing, as the block `when name is nothing` that ends in a `stop` or `give`, or as
/// `stop when name is nothing`.
fn required_name(sentence: &HywaySentence) -> Option<&str> {
    leaving_condition(sentence).and_then(missing_name)
}

/// The name a sentence proves is there from then on: the sentence leaves the item when the name is
/// nothing, and the name is one a sentence introduced and may be nothing.
pub fn narrowed_name<'s>(scope: &Scope, sentence: &'s HywaySentence) -> Option<&'s str> {
    let name = required_name(sentence)?;
    let type_name = scope.local(name)?;
    type_names::is_optional(&type_name).then_some(name)
}

/// The field of the state a sentence proves is there from then on, for a language that does not see
/// that by itself: the sentence leaves the item when the field is nothing. Only in an item that
/// leaves the state as it is, since a transition may change the field afterwards.
pub fn narrowed_field<'s>(scope: &Scope, sentence: &'s HywaySentence) -> Option<&'s str> {
    if is_stateful(scope.item) {
        return None;
    }
    let name = required_name(sentence)?;
    let field = reference(scope, name)?;
    let is_narrowed = field.owner == Owner::State && type_names::is_optional(&field.type_name);
    is_narrowed.then_some(name)
}

/// Takes the name a sentence proves is there as one that is, from here on.
pub fn narrow_name(scope: &Scope, sentence: &HywaySentence) {
    if let Some(name) = narrowed_name(scope, sentence) {
        let type_name = scope.local(name).unwrap_or_default();
        scope.set_local(name, type_names::present(&type_name));
    }
}
