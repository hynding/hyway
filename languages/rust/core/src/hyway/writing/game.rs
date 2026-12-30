use std::collections::{BTreeMap, BTreeSet};

use super::item_kinds::{OPTIONS, STATE};
use super::items::Items;
use super::{found, Written};
use crate::hyway::maps::{hyway_map, HywayMap};
use crate::hyway::page::HywayPicture;
use crate::hyway::{parsed_hyway, HywayFile, HywayItem, HywayLanguage, HywaySources};

type Texts = BTreeMap<String, String>;

/// A game as one language writes it.
#[derive(Debug, Clone)]
pub struct Game {
    pub language: HywayLanguage,
    /// The language's map, with the types the game's layout keeps its numbers in.
    pub map: HywayMap,
    pub file: HywayFile,
    /// The game's topics in the order given.
    pub topics: Vec<HywayFile>,
    /// Every item of the game and of the wrappings.
    pub items: Items,
    pub state: HywayItem,
    pub options: HywayItem,
    /// The names the language spells its own way: its map's reserved words and what the game's
    /// layout gives.
    pub names: Texts,
    /// What the map keeps hyway's own types in, which the wrapped exports go by.
    pub library_types: Texts,
    /// What a page's `## Pictures` says of each, for the game as its page reads it; `None` for the
    /// game itself.
    pub pictures: Option<Vec<HywayPicture>>,
}

/// The texts of `first`, with those of `second` in place of the ones they share a key with.
fn merged(first: &Texts, second: Option<&Texts>) -> Texts {
    let mut texts = first.clone();
    texts.extend(
        second
            .into_iter()
            .flatten()
            .map(|(k, v)| (k.clone(), v.clone())),
    );
    texts
}

fn item_of_kind(file: &HywayFile, kind: &str, description: &str) -> Written<HywayItem> {
    let item = file.items.iter().find(|item| item.kind == kind);
    found(item.cloned(), || description.to_owned())
}

fn parsed_files(texts: &[String]) -> Written<Vec<HywayFile>> {
    texts.iter().map(|text| parsed_hyway(text)).collect()
}

fn items_of<'f>(
    files: impl IntoIterator<Item = &'f HywayFile>,
) -> impl Iterator<Item = &'f HywayItem> {
    files.into_iter().flat_map(|file| &file.items)
}

impl Game {
    /// The game the sources hold, as `language` writes it. Fails when the game's state or its
    /// options are missing, or its language's map is not one hyway can use.
    pub fn new(sources: &HywaySources, language: HywayLanguage) -> Written<Self> {
        let file = parsed_hyway(&sources.game)?;
        let topics = parsed_files(&sources.topics)?;
        let wrappings = parsed_files(&sources.wrappings)?;
        let text = sources.maps.get(&language).map_or("", String::as_str);
        let mut map = hyway_map(text, language)?;
        let types = merged(&map.types, file.types.get(language.name()));
        let library_types = std::mem::replace(&mut map.types, types);
        // What a page file defines is the page's own: the game knows nothing of it.
        let own = topics.iter().filter(|topic| topic.page.is_none());
        let own: Vec<_> = items_of(std::iter::once(&file).chain(own)).collect();
        let phrases: BTreeSet<&str> = own.iter().map(|item| item.phrase.as_str()).collect();
        // A phrase the game defines means its own item, not a wrapping's.
        let wrapped = items_of(&wrappings).filter(|item| !phrases.contains(item.phrase.as_str()));
        Ok(Self {
            language,
            items: own.iter().copied().chain(wrapped).cloned().collect(),
            state: item_of_kind(&file, STATE, "the game's state")?,
            options: item_of_kind(&file, OPTIONS, "the game's options")?,
            names: merged(&map.reserved, file.names.get(language.name())),
            map,
            library_types,
            pictures: None,
            topics,
            file,
        })
    }

    /// Whether this is a game as its page reads it. No function may change a list it is handed or
    /// gives there, since a page shows the game's own.
    pub fn is_shown(&self) -> bool {
        self.pictures.is_some()
    }

    /// The item of the game file that lists its events.
    pub fn events(&self) -> Option<&HywayItem> {
        let mut items = self.file.items.iter();
        items.find(|item| item.kind == super::item_kinds::EVENTS)
    }
}
