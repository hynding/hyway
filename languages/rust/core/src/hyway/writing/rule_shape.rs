use super::{refusal, Written};
use crate::hyway::{type_names, HywayRule};

/// What a rule is asked about, by the name it gives each thing, and the type of what it gives.
#[derive(Debug)]
pub struct RuleShape {
    /// The name of each thing and its type.
    pub items: Vec<(String, String)>,
    pub provides: String,
}

/// The shape of `rule` where a `type_name` (`rule of count giving yes or no`) is expected. Fails
/// when it names more or fewer things than it is asked about, or answers yes or no where another
/// value is wanted.
pub fn rule_shape(rule: &HywayRule, type_name: &str) -> Written<RuleShape> {
    let (taken, provides) = type_names::rule(type_name).unwrap_or_default();
    let is_stray_answer = rule.word.is_some() && provides != type_names::YES_OR_NO;
    if rule.items.len() != taken.len() || is_stray_answer {
        let name = &rule.name;
        return Err(refusal(format!(
            "hyway cannot write the rule \"{name}\": it is not a {type_name}"
        )));
    }
    let types = taken.into_iter().map(ToOwned::to_owned);
    Ok(RuleShape {
        items: rule.items.iter().cloned().zip(types).collect(),
        provides: provides.to_owned(),
    })
}
