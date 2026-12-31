use super::call_inputs::{call_inputs, CallInput};
use super::item_kinds::provided_type;
use super::scope::Scope;
use super::type_of::type_of;
use super::Written;
use crate::hyway::parsing::{plain_captured_parts, Part};
use crate::hyway::{type_names, HywayExpression, HywayItem, HywayRule};

/// The types of a call: of each of its inputs in order, and of what it provides.
#[derive(Debug)]
pub struct BoundTypes {
    pub inputs: Vec<String>,
    pub provides: String,
}

/// The word in `type_name` that stands for any one type: `<item>`.
fn placeholder(type_name: &str) -> Option<&str> {
    let start = type_name.find('<')?;
    let end = start + type_name[start..].find('>')?;
    (end > start + 1).then(|| &type_name[start..=end])
}

/// What `expected`'s placeholder stands for where the type is `actual`; `None` when it has none.
fn binding(expected: &str, actual: &str) -> Option<(String, String)> {
    let placeholder = placeholder(expected)?;
    if actual.is_empty() || self::placeholder(actual).is_some() {
        return None;
    }
    let mut pattern = Vec::new();
    for words in expected.split(placeholder) {
        pattern.extend([Part::Is(words), Part::Longest]);
    }
    pattern.pop();
    let bound = plain_captured_parts(&pattern, actual)?;
    Some((placeholder.to_owned(), (*bound.first()?).to_owned()))
}

/// The type a rule gives, worked out while the names it gives things hold their types.
fn rule_type(scope: &Scope, rule: &HywayRule, type_name: &str) -> Written {
    if rule.word.is_some() {
        return Ok(type_names::YES_OR_NO.to_owned());
    }
    let taken = type_names::rule(type_name).map_or(Vec::new(), |(taken, _)| taken);
    let names: Vec<_> = rule
        .items
        .iter()
        .enumerate()
        .map(|(place, name)| {
            let type_name = taken.get(place).copied().unwrap_or("");
            (name.clone(), type_name.to_owned())
        })
        .collect();
    scope.with_locals(&names, || type_of(scope, &rule.value))
}

/// The types of a call of `item`, with each word that stands for any type (`<item>`) replaced by
/// the type the call hands it for.
pub fn bound_types(
    scope: &Scope,
    item: &HywayItem,
    (inputs, rules): (&[HywayExpression], &[HywayRule]),
) -> Written<BoundTypes> {
    let mut expected: Vec<String> = item.inputs.iter().map(|i| i.type_name.clone()).collect();
    let mut provides = provided_type(item).to_owned();
    let is_open = expected.iter().any(|t| placeholder(t).is_some());
    if !is_open && placeholder(&provides).is_none() {
        return Ok(BoundTypes {
            inputs: expected,
            provides,
        });
    }
    let handed = call_inputs(Some(item), inputs, rules)?;
    for (index, input) in handed.into_iter().enumerate() {
        let type_name = expected.get(index).cloned().unwrap_or_default();
        let bound = match input {
            CallInput::Rule(rule) => {
                let given = rule_type(scope, rule, &type_name)?;
                let wanted = type_names::rule(&type_name).map_or("", |(_, provides)| provides);
                binding(wanted, &given)
            }
            CallInput::Value(value) => binding(&type_name, &type_of(scope, value)?),
        };
        if let Some((placeholder, held)) = bound {
            for open in expected.iter_mut().chain([&mut provides]) {
                *open = open.replace(&placeholder, &held);
            }
        }
    }
    Ok(BoundTypes {
        inputs: expected,
        provides,
    })
}

/// The type the item called `phrase` takes each of its inputs as, in order; none for a phrase that
/// is no item.
pub fn taken_types(
    scope: &Scope,
    phrase: &str,
    call: (&[HywayExpression], &[HywayRule]),
) -> Written<Vec<String>> {
    match scope.game.items.get(phrase) {
        Some(item) => Ok(bound_types(scope, item, call)?.inputs),
        None => Ok(Vec::new()),
    }
}
