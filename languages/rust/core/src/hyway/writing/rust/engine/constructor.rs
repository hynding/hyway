use super::{start_lines, word_reader, Binding, StartOwner, OPTIONS, RANDOM, SEED_TYPE};
use crate::hyway::writing::engine::EnginePlan;
use crate::hyway::writing::rust::snake_name;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayCall, HywayExpression, HywayField};

/// An option as the bindings take it.
struct TakenOption {
    name: String,
    type_name: String,
    /// The line that makes the game's value of it, for a list of words that come as texts.
    reading: Option<String>,
}

/// How the bindings take one option of the game: as it is, or a list of words as texts.
fn taken_option(binding: Binding, option: &HywayField) -> TakenOption {
    let HywayField {
        name, type_name, ..
    } = option;
    let local = snake_name(name);
    let mut reading = None;
    let taken = if type_name == type_names::YES_OR_NO {
        "bool".to_owned()
    } else if type_names::is_list(type_name) {
        let reader = word_reader(type_names::item(type_name));
        reading = Some(format!(
            "let {local} = {local}.into_iter().filter_map(|word| {reader}(&word)).collect();"
        ));
        "Vec<String>".to_owned()
    } else {
        let numbers = &binding.expressions.numbers;
        let number = numbers.member(&binding.game.options, name);
        if type_names::is_optional(type_name) {
            format!("Option<{number}>")
        } else {
            number
        }
    };
    TakenOption {
        name: local,
        type_name: taken,
        reading,
    }
}

/// The game's random made from the host's seed, in the number type its export takes, for the lines
/// that `start` a game: one that draws from it needs it to change.
fn seeded_line(binding: Binding, plan: &EnginePlan, start: &str) -> Written<Option<String>> {
    let Some((seeded, seed)) = plan
        .seeded
        .and_then(|item| Some((item, item.inputs.first()?)))
    else {
        return Ok(None);
    };
    let expressions = binding.expressions;
    let kept = SEED_TYPE.to_owned();
    expressions.numbers.set_local(&seed.name, kept);
    let call = HywayExpression::Call(HywayCall {
        phrase: seeded.phrase.clone(),
        inputs: vec![HywayExpression::Name(seed.name.clone())],
        rules: Vec::new(),
    });
    let made = expressions.value(&call, "")?;
    let is_drawn = start.contains(&format!("&mut {RANDOM}"));
    let change = if is_drawn { "mut " } else { "" };
    Ok(Some(format!("let {change}{RANDOM} = {made};")))
}

/// The line that makes the game's options of the `taken` ones, and of its own defaults for the rest.
fn options_line(binding: Binding, taken: &[TakenOption]) -> String {
    let options = binding.expressions.type_name(&binding.game.options.phrase);
    if taken.is_empty() {
        return format!("let options = {options}::default();");
    }
    let mut names: Vec<String> = taken.iter().map(|option| option.name.clone()).collect();
    if names.len() < binding.game.options.fields.len() {
        names.push(format!("..{options}::default()"));
    }
    format!("let options = {options} {{ {} }};", names.join(", "))
}

/// What makes a game of a host's seed and options; `held` is what the class keeps beside the state.
pub fn constructor(binding: Binding, plan: &EnginePlan, held: &[&str]) -> Written {
    let options = plan.options.iter();
    let taken: Vec<_> = options
        .map(|option| taken_option(binding, option))
        .collect();
    let seed = plan.seeded.and_then(|item| item.inputs.first());
    let seed = seed.map(|seed| format!("{}: {SEED_TYPE}", snake_name(&seed.name)));
    let inputs = taken.iter();
    let inputs = inputs.map(|option| format!("{}: {}", option.name, option.type_name));
    let inputs: Vec<String> = seed.into_iter().chain(inputs).collect();
    let owner = if held.contains(&OPTIONS) {
        StartOwner::KeepingConstructor
    } else {
        StartOwner::SpendingConstructor
    };
    let start = start_lines(binding, &plan.start, owner);
    let mut lines = vec![
        "#[wasm_bindgen(constructor)]".to_owned(),
        "#[must_use]".to_owned(),
        format!("pub fn new({}) -> Game {{", inputs.join(", ")),
    ];
    lines.extend(taken.iter().filter_map(|option| option.reading.clone()));
    lines.push(options_line(binding, &taken));
    lines.extend(seeded_line(binding, plan, &start)?);
    lines.push(start);
    let fields = [&["state"], held].concat().join(", ");
    lines.push(format!("Game {{ {fields} }}\n}}"));
    Ok(lines.join("\n"))
}
