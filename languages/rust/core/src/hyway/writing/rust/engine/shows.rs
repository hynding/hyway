use super::{push_lines, variant, Binding, FlatValue};
use crate::hyway::type_names;
use crate::hyway::writing::engine::{bound_name, Shown, ShownKind};
use crate::hyway::writing::rust::expression_writer::is_deque;
use crate::hyway::writing::rust::panics_section;
use crate::hyway::writing::{found, Written};
use crate::hyway::{HywayExpression, HywayItem};
use crate::patterns::naming_conventions::camel_case;

const EACH: &str = "each";

/// `"a"`, `"b"` or `"c"`: the words as TypeScript spells them, as a sentence lists them.
fn listed(words: &HywayItem) -> String {
    let quoted = words.fields.iter();
    let quoted = quoted.map(|word| format!("`\"{}\"`", camel_case(&word.name)));
    let quoted: Vec<String> = quoted.collect();
    match quoted.split_last() {
        Some((last, others)) if !others.is_empty() => format!("{} or {last}", others.join(", ")),
        Some((last, _)) => last.clone(),
        None => String::new(),
    }
}

fn doc_comment(description: &[String]) -> impl Iterator<Item = String> + '_ {
    description.iter().map(|line| format!("/// {line}"))
}

fn path(binding: Binding, shown: &Shown) -> Written {
    binding.expressions.value(&shown.source, "")
}

/// The choice whose word is shown.
fn choice<'b>(binding: Binding<'b>, shown: &Shown) -> Written<&'b HywayItem> {
    let phrase = type_names::present(&shown.type_name);
    found(binding.game.items.get(phrase), || {
        format!("an item called \"{phrase}\"")
    })
}

/// The word of the choice `value` is, as a text.
fn word(binding: Binding, shown: &Shown, value: &str) -> Written {
    let choice = choice(binding, shown)?;
    let type_name = binding.expressions.type_name(&choice.phrase);
    let arms = choice.fields.iter().map(|word| {
        let text = camel_case(&word.name);
        format!("{type_name}::{} => \"{text}\",", variant(word))
    });
    let arms = arms.collect::<Vec<_>>().join("\n");
    Ok(format!("match {value} {{\n{arms}\n}}\n.to_string()"))
}

/// What the method gives.
fn value(binding: Binding, shown: &Shown) -> Written {
    let path = path(binding, shown)?;
    match shown.kind {
        ShownKind::Plain | ShownKind::OptionalPlain => Ok(path),
        ShownKind::Choice => word(binding, shown, &path),
        ShownKind::OptionalChoice => {
            let word = word(binding, shown, EACH)?;
            Ok(format!("{path}.map(|{EACH}| {word})"))
        }
        ShownKind::Flat => {
            let value = FlatValue {
                type_name: shown.type_name.clone(),
                path: "shown".to_owned(),
                is_borrowed: true,
                ..FlatValue::default()
            };
            let pushed = push_lines(binding, &value).join("\n");
            Ok(format!(
                "let shown = &{path};
let mut numbers = Vec::new();
let flat = &mut numbers;
{pushed}
numbers"
            ))
        }
    }
}

/// What a host should know of how the value comes.
fn note(binding: Binding, shown: &Shown) -> Written {
    Ok(match shown.kind {
        ShownKind::Plain => String::new(),
        ShownKind::OptionalPlain => "`undefined` when there is none.".to_owned(),
        ShownKind::Choice => format!("{}.", listed(choice(binding, shown)?)),
        ShownKind::OptionalChoice => format!(
            "{}, or `undefined` when there is none.",
            listed(choice(binding, shown)?)
        ),
        ShownKind::Flat => "As one flat array, each list after its length.".to_owned(),
    })
}

/// The type the method gives: the value's own, a text for a word, or numbers for a deeper value.
fn given_type(binding: Binding, shown: &Shown) -> Written {
    let is_yes_or_no = type_names::present(&shown.type_name) == type_names::YES_OR_NO;
    let type_name = match shown.kind {
        ShownKind::Flat => return Ok("Vec<f64>".to_owned()),
        ShownKind::Choice | ShownKind::OptionalChoice => "String".to_owned(),
        _ if is_yes_or_no => "bool".to_owned(),
        _ => binding.expressions.numbers.natural(&shown.source)?,
    };
    Ok(if type_names::is_optional(&shown.type_name) {
        format!("Option<{type_name}>")
    } else {
        type_name
    })
}

/// A value of the snapshot, as it is pushed to the flat array.
fn flat_value(binding: Binding, shown: &Shown) -> Written<FlatValue> {
    let expressions = binding.expressions;
    let Shown {
        source, type_name, ..
    } = shown;
    let kept = if type_names::is_list(type_name) {
        expressions.numbers.item_type(source)?
    } else {
        expressions.numbers.natural(source)?
    };
    let state = &binding.game.state;
    Ok(FlatValue {
        type_name: type_name.clone(),
        path: path(binding, shown)?,
        is_borrowed: false,
        kept: (!kept.is_empty()).then_some(kept),
        is_deque: matches!(source, HywayExpression::Name(name) if is_deque(state, name)),
    })
}

/// The method that shows every value of a snapshot at once, so that a host crosses over once for all.
pub fn snapshot_method(binding: Binding, shows: &[Shown]) -> Written {
    let names = shows.iter().map(|shown| format!("`{}`", shown.name));
    let description = [
        "All that a renderer reads, as one flat array: a list after its length, a choice as its \
         place"
            .to_owned(),
        "among its words, and what may be nothing after a 1 or as a 0. In order:".to_owned(),
        format!("{}.", names.collect::<Vec<_>>().join(", ")),
    ];
    let mut pushed = Vec::new();
    for shown in shows {
        pushed.extend(push_lines(binding, &flat_value(binding, shown)?));
    }
    let mut lines: Vec<String> = doc_comment(&description).collect();
    lines.extend(panics_section(&pushed, &description));
    lines.push(format!(
        "#[must_use]
pub fn snapshot(&self) -> Vec<f64> {{
let mut numbers = Vec::new();
let flat = &mut numbers;
{}
numbers
}}",
        pushed.join("\n")
    ));
    Ok(lines.join("\n"))
}

/// The method that shows one value, under what a host should know of it.
pub fn shown_method(binding: Binding, shown: &Shown) -> Written {
    let first = shown.about.first().cloned().unwrap_or_default();
    let mut start = vec![note(binding, shown)?, first];
    start.retain(|part| !part.is_empty());
    let mut description = vec![start.join(" ")];
    description.extend(shown.about.iter().skip(1).cloned());
    description.retain(|line| !line.is_empty());
    let value = value(binding, shown)?;
    let body: Vec<String> = value.lines().map(str::to_owned).collect();
    let mut lines: Vec<String> = doc_comment(&description).collect();
    lines.extend(panics_section(&body, &description));
    let name = bound_name(&shown.name, binding.game);
    let given = given_type(binding, shown)?;
    lines.push(format!(
        "#[must_use]\npub fn {name}(&self) -> {given} {{\n{value}\n}}"
    ));
    Ok(lines.join("\n"))
}
