use super::shape_numbers::{shape_numbers, ShapeNumber};
use crate::hyway::writing::item_kinds::{is_creation, is_stateful, CHOICE};
use crate::hyway::writing::sentences::is_eventful;
use crate::hyway::writing::{found, refusal, Game, Written};
use crate::hyway::{type_names, HywayEngineName, HywayInput, HywayItem};

/// How an engine is given one input of what it does.
#[derive(Debug, Clone)]
pub enum InputKind<'g> {
    /// The options the engine was started with.
    Options,
    /// The engine's own random.
    Random,
    /// A word from the host.
    Choice,
    /// A number from the host.
    Number,
    /// The numbers a shape is made of, from the host.
    Shape(Vec<ShapeNumber<'g>>),
}

/// One input of what an engine does, and how it is given.
#[derive(Debug, Clone)]
pub struct DoneInput<'g> {
    pub input: &'g HywayInput,
    pub kind: InputKind<'g>,
}

/// What the host gets of one thing an engine does.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Given {
    Nothing,
    /// Its yes or no.
    Answer,
    /// Nothing, though it reports events.
    KeptEvents,
    /// The events it reports.
    Events,
}

/// One thing an engine does for a host: the `item` it does, a creation or a transition, under the
/// `name` the host calls it by.
#[derive(Debug, Clone)]
pub struct Done<'g> {
    pub name: &'g str,
    pub item: &'g HywayItem,
    pub inputs: Vec<DoneInput<'g>>,
    pub gives: Given,
}

impl<'g> Done<'g> {
    /// Whether it starts a new state, where the others change the one there is.
    pub fn is_starting(&self) -> bool {
        is_creation(self.item)
    }

    /// Whether it reports events, given to the host or not.
    pub fn is_eventful(&self) -> bool {
        matches!(self.gives, Given::Events | Given::KeptEvents)
    }

    /// The inputs a host gives: a choice's word and numbers. The engine keeps the others itself.
    pub fn host_inputs(&self) -> impl Iterator<Item = &DoneInput<'g>> {
        self.inputs.iter().filter(|input| input.is_from_host())
    }

    /// The input that is a choice's word; an engine takes at most one.
    pub fn word(&self) -> Option<&DoneInput<'g>> {
        let mut inputs = self.inputs.iter();
        inputs.find(|input| matches!(input.kind, InputKind::Choice))
    }
}

impl DoneInput<'_> {
    pub fn is_from_host(&self) -> bool {
        !matches!(self.kind, InputKind::Options | InputKind::Random)
    }
}

/// How the engine gives the input; `None` when it has no way to.
fn input_kind<'g>(game: &'g Game, input: &'g HywayInput, random: &str) -> Option<InputKind<'g>> {
    let type_name = input.type_name.as_str();
    if input.name == game.options.phrase {
        return Some(InputKind::Options);
    }
    if !random.is_empty() && type_name == random {
        return Some(InputKind::Random);
    }
    if type_names::is_number(type_name) {
        return Some(InputKind::Number);
    }
    if game.items.get(type_name)?.kind == CHOICE {
        return Some(InputKind::Choice);
    }
    shape_numbers(game, type_name).map(InputKind::Shape)
}

/// What the host gets of the game's `item`.
fn given(game: &Game, item: &HywayItem) -> Given {
    let engine = game.file.engine.as_ref();
    if is_eventful(&game.items, &item.phrase) {
        return if engine.is_some_and(|engine| engine.is_reporting) {
            Given::Events
        } else {
            Given::KeptEvents
        };
    }
    if item.provides.as_deref() == Some(type_names::YES_OR_NO) {
        Given::Answer
    } else {
        Given::Nothing
    }
}

/// `item` as the engine does it, under `name`. Fails for an input the engine has no way to give:
/// anything but the options, the random, numbers, shapes of numbers and one choice.
pub fn item_done<'g>(
    game: &'g Game,
    (name, item): (&'g str, &'g HywayItem),
    random: &str,
) -> Written<Done<'g>> {
    let refused = |input: &HywayInput| {
        let (input, source) = (&input.name, &item.phrase);
        refusal(format!(
            "hyway cannot give \"{input}\" to \"{source}\" through an engine yet"
        ))
    };
    let inputs = item.inputs.iter().map(|input| {
        let kind = input_kind(game, input, random).ok_or_else(|| refused(input))?;
        Ok(DoneInput { input, kind })
    });
    let inputs: Vec<DoneInput> = inputs.collect::<Written<_>>()?;
    let mut words = inputs
        .iter()
        .filter(|input| matches!(input.kind, InputKind::Choice));
    if let Some(second) = words.nth(1) {
        return Err(refused(second.input));
    }
    Ok(Done {
        name,
        item,
        inputs,
        gives: given(game, item),
    })
}

/// One line of the engine's `does`, worked out; `random` is the type of the game's random, "" when
/// it has none. Fails when the game has no such item, when it is not one that gives a state, and for
/// whatever `item_done` fails for.
pub fn done<'g>(game: &'g Game, line: &'g HywayEngineName, random: &str) -> Written<Done<'g>> {
    let source = &line.source;
    let item = found(game.items.get(source), || {
        format!("an item called \"{source}\"")
    })?;
    if !is_stateful(item) {
        return Err(refusal(format!(
            "hyway cannot do \"{source}\" through an engine: it is not a transition"
        )));
    }
    item_done(game, (&line.name, item), random)
}
