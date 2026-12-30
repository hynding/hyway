use super::item_kinds::is_written_kind;
use super::{found, Game, Written};
use crate::hyway::HywayFile;

/// The game's topics in the order its layout lists them, then the ones it does not list, in the
/// order given. The files with the game's `## Page` and its pictures are none of them. A topic is
/// listed by its title without the game's: `movement` for `Snake movement`. Fails for a listed
/// topic the game does not have.
pub fn ordered_topics(game: &Game) -> Written<Vec<&HywayFile>> {
    let is_topic = |file: &&HywayFile| file.page.is_none() && file.artwork.is_none();
    let topics = game.topics.iter().filter(is_topic);
    let topics: Vec<_> = topics.collect();
    let mut ordered: Vec<&HywayFile> = Vec::with_capacity(topics.len());
    for name in &game.file.topics {
        let title = format!("{} {name}", game.file.title);
        let topic = topics.iter().find(|topic| topic.title == title);
        ordered.push(found(topic, || format!("the topic \"{name}\""))?);
    }
    let listed = ordered.len();
    for topic in topics {
        if !ordered[..listed]
            .iter()
            .any(|other| std::ptr::eq(*other, topic))
        {
            ordered.push(topic);
        }
    }
    Ok(ordered)
}

/// The game's items that are code of their own, each written by `item_code` from its phrase, in
/// the order the layout gives the game's topics and of the items in each.
pub fn written_items(game: &Game, item_code: fn(&Game, &str) -> Written) -> Written<Vec<String>> {
    ordered_topics(game)?
        .iter()
        .flat_map(|topic| &topic.items)
        .filter(|item| is_written_kind(item))
        .map(|item| item_code(game, &item.phrase))
        .collect()
}
