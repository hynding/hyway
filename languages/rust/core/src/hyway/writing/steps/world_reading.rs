use super::sentence_parts::{introduced_names, without_names};
use crate::hyway::writing::expressions::inner_expressions;
use crate::hyway::writing::used_imports::{is_word, named_rests};
use crate::hyway::writing::Game;
use crate::hyway::{
    HywayExpression, HywaySentenceKind, HywayStep, HywayStepLine, HywayStepLineKind as Line,
};

/// The lines of a step and of its `each` blocks, one after the other.
fn all_lines(lines: &[HywayStepLine]) -> Vec<&HywayStepLine> {
    let mut all = Vec::with_capacity(lines.len());
    for line in lines {
        all.push(line);
        if let Line::Each { lines, .. } = &line.kind {
            all.extend(all_lines(lines));
        }
    }
    all
}

/// Whether the value reads the name itself; a phrase it calls may share its words.
fn is_name_in(value: &HywayExpression, name: &str) -> bool {
    matches!(value, HywayExpression::Name(other) if other == name)
        || inner_expressions(value)
            .into_iter()
            .any(|inner| is_name_in(inner, name))
}

/// Whether the text after a name asks it for something, as `name of value` does.
fn is_asking(rest: &str) -> bool {
    let after = rest.strip_prefix(" of");
    after.is_some_and(|after| !after.starts_with(is_word))
}

/// Whether the line reads the name, which it does not where it introduces it (`_name_`), where it
/// asks something for a field or an item of that name (`name of value`), nor where a `let` says it
/// as a part of a longer phrase (`a tile pair with ...`).
fn is_reading(line: &HywayStepLine, name: &str) -> bool {
    if let Line::Sentence(sentence) = &line.kind {
        if let HywaySentenceKind::Let { value, .. } = &sentence.kind {
            return is_name_in(value, name);
        }
    }
    let text = without_names(&line.text);
    let mut rests = named_rests(&text, name);
    rests.any(|rest| !is_asking(rest))
}

/// Whether the step reads the value an earlier step left in the world under `name`: it reads the
/// name, and does not introduce it itself before.
pub fn is_reading_world(step: &HywayStep, name: &str) -> bool {
    let is_introducing = |text: &str| introduced_names(text).contains(&name);
    if is_introducing(&step.sentence) {
        return false;
    }
    let lines = all_lines(&step.lines);
    let read = lines.iter().position(|line| is_reading(line, name));
    let introduced = lines.iter().position(|line| is_introducing(&line.text));
    read.is_some_and(|read| introduced.is_none_or(|introduced| read <= introduced))
}

/// The name of a value a new state is started with that is read from the world: the options, or a
/// value named like one of the state's fields. There is no state yet to read it from.
pub fn is_held_in_world<'e>(game: &Game, input: &'e HywayExpression) -> Option<&'e str> {
    let HywayExpression::Name(name) = input else {
        return None;
    };
    let is_field = game.state.fields.iter().any(|field| field.name == *name);
    (is_field || *name == game.options.phrase).then_some(name)
}
