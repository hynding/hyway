use super::{variant, word_reader, Binding};
use crate::hyway::type_names;
use crate::hyway::writing::engine::{
    bound_name, flat_inputs, Done, DoneInput, FlatInput, Given, InputKind,
};
use crate::hyway::writing::rust::snake_name;
use crate::hyway::writing::{found, Written};
use crate::patterns::naming_conventions::camel_case;

/// What a word the host gave is called once it is read.
const READ: &str = "read";

/// Whose options and random a start takes.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StartOwner {
    /// The game there is, which gets the new state and starts again from the same options.
    Game,
    /// The constructor, which keeps its options for the game it makes.
    KeepingConstructor,
    /// The constructor, which has no more use for its options.
    SpendingConstructor,
}

/// The function that reads a word of the choice `phrase`, as TypeScript spells it, for the methods
/// that take one.
pub fn reader_block(binding: Binding, phrase: &str) -> Written {
    let choice = found(binding.game.items.get(phrase), || {
        format!("an item called \"{phrase}\"")
    })?;
    let name = binding.expressions.type_name(phrase);
    let arms = choice.fields.iter().map(|word| {
        let text = camel_case(&word.name);
        format!("\"{text}\" => Some({name}::{}),", variant(word))
    });
    let arms = arms.collect::<Vec<_>>().join("\n");
    let reader = word_reader(phrase);
    Ok(format!(
        "fn {reader}(name: &str) -> Option<{name}> {{\nmatch name {{\n{arms}\n_ => None,\n}}\n}}"
    ))
}

/// The options a start takes: its own where it keeps them, which its owner or a later line still
/// needs.
fn start_options(
    binding: Binding,
    (start, given): (&Done, &DoneInput),
    owner: StartOwner,
) -> String {
    let ownership = &binding.expressions.ownership;
    let path = if owner == StartOwner::Game {
        "self.options"
    } else {
        "options"
    };
    if ownership.is_lent(start.item, given.input) {
        return format!("&{path}");
    }
    let is_spent = owner == StartOwner::SpendingConstructor;
    if is_spent || ownership.is_copied(&given.input.type_name) {
        path.to_owned()
    } else {
        format!("{path}.clone()")
    }
}

/// The lines that start a new game from its owner's options and random. A game there is gets the new
/// state; where there is none yet, the state is a local.
pub fn start_lines(binding: Binding, start: &Done, owner: StartOwner) -> String {
    let is_restart = owner == StartOwner::Game;
    let random = if is_restart {
        "&mut self.rng"
    } else {
        "&mut rng"
    };
    let values = start.inputs.iter().map(|given| match given.kind {
        InputKind::Random => random.to_owned(),
        _ => start_options(binding, (start, given), owner),
    });
    let values = values.collect::<Vec<_>>().join(", ");
    let expressions = binding.expressions;
    let state = expressions.type_name(&binding.game.state.phrase);
    let call = format!("{state}::{}({values})", expressions.item_name(start.item));
    match (start.is_eventful(), is_restart) {
        (false, true) => format!("self.state = {call};"),
        (false, false) => format!("let state = {call};"),
        (true, false) => format!("let (state, _) = {call};"),
        (true, true) if start.gives == Given::Events => {
            format!("let (state, events) = {call};\nself.state = state;\nflat_events(&events)")
        }
        (true, true) => format!("let (state, _) = {call};\nself.state = state;"),
    }
}

/// The type of one flat value: the number's own, or a text for a word.
fn taken_type(binding: Binding, flat: &FlatInput) -> String {
    let numbers = &binding.expressions.numbers;
    if let Some(number) = flat.number {
        let owner = binding.game.items.get(number.owner);
        let name = number.path.last().copied().unwrap_or("");
        return owner.map_or_else(String::new, |owner| numbers.member(owner, name));
    }
    match flat.given.kind {
        InputKind::Number => numbers.kept(&flat.given.input.type_name, None),
        _ => "&str".to_owned(),
    }
}

/// A shape made of the numbers whose names start with `name`, inner shapes and all.
fn made(binding: Binding, type_name: &str, name: &str) -> String {
    let fields = binding.game.items.get(type_name).map(|item| &item.fields);
    let pairs = fields.into_iter().flatten().map(|field| {
        let flat = format!("{name} {}", field.name);
        let value = if type_names::is_number(&field.type_name) {
            snake_name(&flat)
        } else {
            made(binding, &field.type_name, &flat)
        };
        format!("{}: {value}", snake_name(&field.name))
    });
    let pairs = pairs.collect::<Vec<_>>().join(", ");
    format!("{} {{ {pairs} }}", binding.expressions.type_name(type_name))
}

/// What the transition is handed for one input, a shape made again from its numbers.
fn handed(binding: Binding, done: &Done, given: &DoneInput) -> String {
    let input = given.input;
    match given.kind {
        InputKind::Random => "&mut self.rng".to_owned(),
        InputKind::Number => snake_name(&input.name),
        InputKind::Shape(_) => {
            let is_lent = binding.expressions.ownership.is_lent(done.item, input);
            let borrow = if is_lent { "&" } else { "" };
            format!("{borrow}{}", made(binding, &input.type_name, &input.name))
        }
        InputKind::Choice | InputKind::Options => READ.to_owned(),
    }
}

fn body(binding: Binding, done: &Done) -> String {
    let values = done.inputs.iter();
    let values = values.map(|given| handed(binding, done, given));
    let values = values.collect::<Vec<_>>().join(", ");
    let name = binding.expressions.item_name(done.item);
    let mut call = format!("self.state.{name}({values})");
    if done.gives == Given::Events {
        call = format!("flat_events(&{call})");
    }
    let reading = done.word().map(|given| {
        let input = given.input;
        format!(
            "{}({})",
            word_reader(&input.type_name),
            snake_name(&input.name)
        )
    });
    match (reading, done.gives) {
        (None, Given::Events | Given::Answer) => call,
        (None, _) => format!("{call};"),
        (Some(reading), Given::Events) => {
            format!("{reading}.map_or_else(Vec::new, |{READ}| {call})")
        }
        (Some(reading), Given::Answer) => format!("{reading}.is_some_and(|{READ}| {call})"),
        (Some(reading), _) => format!("if let Some({READ}) = {reading} {{\n{call};\n}}"),
    }
}

/// The method for one thing the engine does, under the item's description.
pub fn done_method(binding: Binding, done: &Done) -> String {
    let name = bound_name(done.name, binding.game);
    let given = match done.gives {
        Given::Events => " -> Vec<f64>",
        Given::Answer => " -> bool",
        Given::Nothing | Given::KeptEvents => "",
    };
    if done.is_starting() {
        let lines = start_lines(binding, done, StartOwner::Game);
        return format!("pub fn {name}(&mut self){given} {{\n{lines}\n}}");
    }
    let mut taken = vec!["&mut self".to_owned()];
    taken.extend(flat_inputs(done).iter().map(|flat| {
        let type_name = taken_type(binding, flat);
        format!("{}: {type_name}", snake_name(&flat.name))
    }));
    let taken = taken.join(", ");
    let described = done.item.description.iter();
    let mut lines: Vec<String> = described.map(|line| format!("/// {line}")).collect();
    let body = body(binding, done);
    lines.push(format!("pub fn {name}({taken}){given} {{\n{body}\n}}"));
    lines.join("\n")
}
