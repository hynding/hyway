use super::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayItem, HywayRule};

/// One thing a call hands over.
#[derive(Debug, Clone, Copy)]
pub enum CallInput<'a> {
    Value(&'a HywayExpression),
    Rule(&'a HywayRule),
}

/// What a call hands `item`, in the order of the item's inputs: the values it names one after
/// another, with each rule under it in the place of the input it is handed as. Fails when the item
/// takes a rule the call does not have, or the other way round.
pub fn call_inputs<'a>(
    item: Option<&HywayItem>,
    inputs: &'a [HywayExpression],
    rules: &'a [HywayRule],
) -> Written<Vec<CallInput<'a>>> {
    let expected = item.map_or(&[][..], |item| &item.inputs);
    let phrase = item.map_or("", |item| &item.phrase);
    let taken: Vec<_> = expected
        .iter()
        .enumerate()
        .filter(|(_, input)| type_names::is_rule(&input.type_name))
        .collect();
    let is_stray = |rule: &&HywayRule| !taken.iter().any(|(_, input)| input.name == rule.name);
    if let Some(stray) = rules.iter().find(is_stray) {
        let problem = format!("the rule \"{}\": it takes no such rule", stray.name);
        return Err(refusal(format!("hyway cannot hand \"{phrase}\" {problem}")));
    }
    let mut handed: Vec<_> = inputs.iter().map(CallInput::Value).collect();
    for (place, input) in taken {
        let rule = rules.iter().find(|rule| rule.name == input.name);
        let rule = rule.ok_or_else(|| {
            let missing = &input.name;
            refusal(format!(
                "hyway cannot call \"{phrase}\" without its rule \"{missing}\""
            ))
        })?;
        handed.insert(place.min(handed.len()), CallInput::Rule(rule));
    }
    Ok(handed)
}
