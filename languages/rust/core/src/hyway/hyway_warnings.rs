use std::collections::BTreeMap;

use super::formatting::{hyway_place, HywayPlace};
use super::naming_words::naming_words;
use super::writing::typescript::page::is_usable_on_page;
use super::writing::Game;
use super::{
    parsed_hyway, HywayError, HywayItem, HywayLanguage, HywayProblem, HywaySources,
    HywayWrittenFile,
};

/// What an item that its phrase alone stands for is called, and `None` for any other. An item that
/// takes inputs is called with them, which no name can be.
fn kind_name(item: &HywayItem) -> Option<&'static str> {
    match item.kind.as_str() {
        _ if !item.inputs.is_empty() => None,
        "=" => Some("constant"),
        "%" => Some("function"),
        "?" => Some("predicate"),
        _ => None,
    }
}

/// What the items that a phrase alone stands for are called, by phrase.
fn kinds<'i>(items: impl IntoIterator<Item = &'i HywayItem>) -> BTreeMap<String, &'static str> {
    let mut kinds = BTreeMap::new();
    for item in items {
        // An item that stands in place of another hides it, whatever its kind is.
        kinds.remove(&item.phrase);
        kinds.extend(kind_name(item).map(|kind| (item.phrase.clone(), kind)));
    }
    kinds
}

/// What the sentences of a file may call by a phrase alone: the items of its game, or what a page
/// has in their place.
fn callable_kinds(
    game: &Game,
    file: &HywayWrittenFile,
) -> Result<BTreeMap<String, &'static str>, HywayError> {
    if hyway_place(&file.path) != HywayPlace::Page {
        return Ok(kinds(game.items.iter()));
    }
    let own = parsed_hyway(&file.text)?.items;
    let usable = game.items.iter();
    let usable = usable.filter(|item| is_usable_on_page(game, item));
    Ok(kinds(usable.chain(&own)))
}

fn file_warnings(game: &Game, file: &HywayWrittenFile) -> Result<Vec<HywayProblem>, HywayError> {
    let kinds = callable_kinds(game, file)?;
    let words = naming_words(&file.text).into_iter();
    let warnings = words.filter_map(|(name, index)| {
        let kind = kinds.get(name)?;
        let message =
            format!("the name \"{name}\" hides the {kind} \"{name}\" here: give it another name");
        Some(HywayProblem {
            path: file.path.clone(),
            line: Some(index + 1),
            message,
        })
    });
    Ok(warnings.collect())
}

/// What is allowed in the hyway `files` of a game and seldom meant, each at its line: a name given by
/// a `let`, an `each`, a search or a rule that hides a constant, function or predicate of the same
/// phrase. `sources` are those the game is written from.
///
/// # Errors
/// A `HywayError` when the game cannot be put together or a file cannot be read.
pub fn hyway_warnings(
    files: &[HywayWrittenFile],
    sources: &HywaySources,
) -> Result<Vec<HywayProblem>, HywayError> {
    let game = Game::new(sources, HywayLanguage::TypeScript)?;
    let mut warnings = Vec::new();
    for file in files {
        warnings.extend(file_warnings(&game, file)?);
    }
    Ok(warnings)
}
