use std::collections::{BTreeMap, BTreeSet};

use super::{PageKept, PageView, SNAPSHOT};
use crate::hyway::writing::engine::EnginePlan;
use crate::hyway::writing::item_kinds::{
    is_constant, is_written_kind, CREATION, OPTIONS, SHAPE, STATE, TRANSITION,
};
use crate::hyway::writing::stateless::is_stateless;
use crate::hyway::writing::Game;
use crate::hyway::{type_names, HywayField, HywayFile, HywayItem};

/// What the written code calls a snapshot together with what the page has beside it.
const FULL_SNAPSHOT: &str = "View";
/// The kinds of what a page file defines for its state alone, which nothing calls by name.
const STATE_KINDS: [&str; 3] = [STATE, OPTIONS, CREATION];

/// What a page has beside its game's file.
pub struct Beside<'b, 'g> {
    pub engine: &'b EnginePlan<'g>,
    pub kept: Option<&'b PageKept>,
    pub view: Option<&'b PageView<'g>>,
}

fn field(name: &str, type_name: &str) -> HywayField {
    HywayField {
        name: name.to_owned(),
        type_name: type_name.to_owned(),
        keys: BTreeMap::new(),
        fields: Vec::new(),
    }
}

fn own_item(phrase: &str, kind: &str) -> HywayItem {
    HywayItem {
        phrase: phrase.to_owned(),
        kind: kind.to_owned(),
        is_private: true,
        ..HywayItem::default()
    }
}

impl Beside<'_, '_> {
    /// The type of the events the page reads; "" when it reads none.
    fn event_type(&self) -> &str {
        let kept = self.kept.map_or("", |kept| &kept.event_type);
        self.view.map_or(kept, |view| view.event_type)
    }

    /// What a page reads of its game: what the engine shows and what the page has beside it.
    fn fields(&self) -> Vec<HywayField> {
        let shows = self.engine.shows.iter();
        let mut fields: Vec<_> = shows
            .map(|shown| field(&shown.name, &shown.type_name))
            .collect();
        let events = self.event_type();
        if !events.is_empty() {
            fields.push(field("events", &type_names::list(events)));
        }
        let answers = self.kept.into_iter().flat_map(|kept| &kept.answers);
        fields.extend(answers.map(|answer| field(&answer.name, &answer.type_name)));
        if let Some(view) = self.view {
            fields.push(field("dealing", type_names::YES_OR_NO));
            let own = view.options.iter().chain(view.fields);
            fields.extend(own.map(|own| field(&own.name, &own.type_name)));
        }
        fields
    }

    /// Each word of the events a page reads as a type of its own, with what it carries as its
    /// fields.
    fn event_items(&self, game: &Game) -> Vec<HywayItem> {
        let event_type = self.event_type();
        let words = game.items.get(event_type).into_iter();
        let words = words.flat_map(|events| &events.fields);
        words
            .map(|word| HywayItem {
                fields: word.fields.clone(),
                ..own_item(&type_names::event(event_type, &word.name), SHAPE)
            })
            .collect()
    }

    /// What the engine does, as transitions of a page with a state of its own.
    fn done_items(&self) -> Vec<HywayItem> {
        let does = self.engine.does.iter().filter(|_| self.view.is_some());
        does.map(|done| HywayItem {
            inputs: done
                .host_inputs()
                .map(|given| given.input.clone())
                .collect(),
            description: done.item.description.clone(),
            ..own_item(done.name, TRANSITION)
        })
        .collect()
    }
}

/// Whether a page may name an item of its game: a type, a wrapping, a constant of the game file, or
/// a function for all to call that reads no state, since a page has only a snapshot to work with.
pub fn is_usable_on_page(game: &Game, item: &HywayItem) -> bool {
    if !item.wraps.is_empty() {
        return true;
    }
    if is_constant(item) {
        return game.file.items.contains(item);
    }
    !is_written_kind(item) || (!item.is_private && is_stateless(game, item))
}

/// The game as its page `file` reads it: its state is what the engine shows and what the page has
/// beside it, and there are no options. The items the page file defines are there in place of the
/// game's own.
pub fn page_game(game: &Game, file: &HywayFile, beside: &Beside) -> Game {
    let called = file.items.iter();
    let called = called.filter(|item| !STATE_KINDS.contains(&item.kind.as_str()));
    let called: Vec<HywayItem> = called.cloned().collect();
    // A name the game's layout gives is not that of an item of the page called the same.
    let own: BTreeSet<&str> = called.iter().map(|item| item.phrase.as_str()).collect();
    let mut names = game.names.clone();
    names.retain(|phrase, _| !own.contains(phrase.as_str()));
    if beside.kept.is_some() || beside.view.is_some() {
        names.insert(SNAPSHOT.to_owned(), FULL_SNAPSHOT.to_owned());
    }
    let usable = game
        .items
        .iter()
        .filter(|item| is_usable_on_page(game, item));
    let added = beside.event_items(game).into_iter();
    let added = added.chain(beside.done_items());
    let items = usable.cloned().chain(added).chain(called).collect();
    Game {
        language: game.language,
        map: game.map.clone(),
        file: HywayFile::default(),
        topics: Vec::new(),
        items,
        state: HywayItem {
            fields: beside.fields(),
            ..own_item(SNAPSHOT, STATE)
        },
        options: own_item(&game.options.phrase, OPTIONS),
        names,
        library_types: game.library_types.clone(),
        pictures: Some(file.pictures.clone()),
    }
}
