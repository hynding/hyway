use super::done::{done, item_done, Done};
use super::engine_option::engine_option;
use super::shown::{shown, Shown, ShownKind};
use crate::hyway::writing::item_kinds::{is_creation, FUNCTION};
use crate::hyway::writing::{found, Game, Written};
use crate::hyway::{HywayEngineName, HywayField, HywayItem};

/// A game's engine, worked out from its `## Engine`.
#[derive(Debug)]
pub struct EnginePlan<'g> {
    /// What every snapshot shows.
    pub shows: Vec<Shown>,
    pub does: Vec<Done<'g>>,
    /// The functions among what it does, which it works out when asked.
    pub asked: Vec<Shown>,
    /// What starts a new game.
    pub start: Done<'g>,
    /// The options a host sets one by one.
    pub options: Vec<&'g HywayField>,
    /// The export that makes the game's random from a seed; `None` for a game that draws nothing.
    pub seeded: Option<&'g HywayItem>,
    /// The type of the game's random; "" for a game that draws nothing.
    pub random_type: &'g str,
    /// The game's events, when the engine hands them to the host.
    pub reported: Option<&'g HywayItem>,
}

/// The game's first creation that takes nothing but its options and its random.
fn own_start<'g>(game: &'g Game, random: &str) -> Written<Option<Done<'g>>> {
    let is_start = |item: &&HywayItem| {
        let is_given =
            |name: &str, type_name: &str| name == game.options.phrase || type_name == random;
        let mut inputs = item.inputs.iter();
        is_creation(item)
            && !item.is_private
            && inputs.all(|input| is_given(&input.name, &input.type_name))
    };
    let item = game.items.iter().find(is_start);
    let start = item.map(|item| item_done(game, (&item.phrase, item), random));
    start.transpose()
}

/// The export called `phrase` that makes the game's random; `None` for a game that names none.
fn seeded_random<'g>(game: &'g Game, phrase: &str) -> Written<Option<&'g HywayItem>> {
    if phrase.is_empty() {
        return Ok(None);
    }
    let item = game.items.get(phrase);
    found(item, || format!("an item called \"{phrase}\"")).map(Some)
}

/// The game's engine, worked out from its `## Engine`. A game whose engine does nothing that starts
/// one begins with the creation the options and the random suffice for, as a game does whose restart
/// keeps something. Fails when the game has no engine, no such creation, when it reports events the
/// game does not have, and for a line that cannot cross a flat API.
pub fn engine_plan(game: &Game) -> Written<EnginePlan<'_>> {
    let engine = found(game.file.engine.as_ref(), || "the game's engine".to_owned())?;
    let seeded = seeded_random(game, &engine.random)?;
    let random_type = seeded.and_then(|item| item.provides.as_deref());
    let random_type = random_type.unwrap_or("");
    let is_asked = |line: &&HywayEngineName| {
        let item = game.items.get(&line.source);
        item.is_some_and(|item| item.kind == FUNCTION)
    };
    let (asked, does): (Vec<_>, Vec<_>) = engine.does.iter().partition(is_asked);
    let does = does.into_iter().map(|line| done(game, line, random_type));
    let does: Vec<Done> = does.collect::<Written<_>>()?;
    let shows = engine.shows.iter().map(|line| shown(game, line));
    let shows = shows.collect::<Written<_>>()?;
    let asked = asked.into_iter().map(|line| shown(game, line));
    let asked = asked.collect::<Written<_>>()?;
    let start = match does.iter().find(|done| done.is_starting()) {
        Some(start) => Some(start.clone()),
        None => own_start(game, random_type)?,
    };
    let start = found(start, || "what starts a new game".to_owned())?;
    let options = engine.options.iter().map(|name| engine_option(game, name));
    let options = options.collect::<Written<_>>()?;
    let mut reported = None;
    if engine.is_reporting {
        let events = found(game.events(), || "the events the engine reports".to_owned())?;
        reported = Some(events);
    }
    Ok(EnginePlan {
        shows,
        does,
        asked,
        start,
        options,
        seeded,
        random_type,
        reported,
    })
}

impl EnginePlan<'_> {
    /// The values that cross in a flat array of numbers: all a snapshot shows, and some the engine
    /// works out when asked.
    pub fn flat_shown(&self) -> impl Iterator<Item = &Shown> {
        let asked = self.asked.iter();
        let asked = asked.filter(|shown| shown.kind == ShownKind::Flat);
        self.shows.iter().chain(asked)
    }
}
