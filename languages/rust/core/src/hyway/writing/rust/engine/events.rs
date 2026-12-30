use super::{push_lines, variant, Binding, FlatValue, FLAT};
use crate::hyway::writing::rust::{snake_name, LANGUAGE};
use crate::hyway::{HywayField, HywayItem};

/// Lines that push one number each, as one that adds them all; any other lines as they are.
fn joined_pushes(lines: Vec<String>) -> Vec<String> {
    let pushed = lines
        .iter()
        .map(|line| line.strip_prefix("flat.push(")?.strip_suffix(");"));
    let pushed: Option<Vec<&str>> = pushed.collect();
    match pushed {
        Some(pushed) if pushed.len() > 1 => {
            vec![format!("flat.extend([{}]);", pushed.join(", "))]
        }
        _ => lines,
    }
}

/// One arm of the match over a borrowed event, so that what it carries is borrowed too.
fn arm(binding: Binding, name: &str, (place, event): (usize, &HywayField)) -> String {
    let names = event.fields.iter().map(|field| snake_name(&field.name));
    let names: Vec<String> = names.collect();
    let taken = if names.is_empty() {
        String::new()
    } else {
        format!(" {{ {} }}", names.join(", "))
    };
    let mut lines = vec![format!("flat.push({place}.0);")];
    for field in &event.fields {
        let value = FlatValue {
            type_name: field.type_name.clone(),
            path: snake_name(&field.name),
            is_borrowed: true,
            kept: field.keys.get(LANGUAGE).cloned(),
            is_deque: false,
        };
        lines.extend(push_lines(binding, &value));
    }
    let lines = joined_pushes(lines).join("\n");
    format!("{name}::{}{taken} => {{\n{lines}\n}}", variant(event))
}

/// The functions that lay the game's `events` out as one flat array of numbers, one for an event and
/// one for them all: each event is its place among the game's events, then what it carries.
pub fn event_blocks(binding: Binding, events: &HywayItem) -> [String; 2] {
    let name = binding.expressions.type_name(&events.phrase);
    let arms = events.fields.iter().enumerate();
    let arms = arms.map(|event| arm(binding, &name, event));
    let arms = arms.collect::<Vec<_>>().join("\n");
    [
        format!(
            "fn push_event(flat: &mut Vec<{FLAT}>, event: &{name}) {{\nmatch event {{\n{arms}\n}}\n}}"
        ),
        format!(
            "/// Each event as its place among the game's events, then what it carries.
fn flat_events(events: &[{name}]) -> Vec<{FLAT}> {{
let mut flat = Vec::new();
for event in events {{
push_event(&mut flat, event);
}}
flat
}}"
        ),
    ]
}
