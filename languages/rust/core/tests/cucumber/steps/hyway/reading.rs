use cucumber::gherkin::Step;
use cucumber::given;

use super::parsing::{file_text, hyway_texts, map_text, parse_language};
use crate::steps::docstring::docstring;
use crate::world::CoreWorld;

#[given("the hyway game:")]
fn game(world: &mut CoreWorld, step: &Step) {
    docstring(step).clone_into(&mut world.hyway.game);
}

#[given("the hyway topic:")]
fn topic(world: &mut CoreWorld, step: &Step) {
    docstring(step).clone_into(&mut world.hyway.topic);
}

#[given("the game's other topic:")]
fn other_topic(world: &mut CoreWorld, step: &Step) {
    world.hyway.topics.push(docstring(step).to_owned());
}

#[given("the hyway wrapping:")]
fn wrapping(world: &mut CoreWorld, step: &Step) {
    world.hyway.wrappings.push(docstring(step).to_owned());
}

#[given(regex = r#"(?s)^the (\w+) map with "(.+)" as "(.+)"$"#)]
fn changed_map(world: &mut CoreWorld, name: String, entry: String, changed: String) {
    let language = parse_language(&name);
    let map = map_text(&world.hyway, language);
    assert!(map.contains(&entry), "the {name} map does not say {entry}");
    let map = map.replacen(&entry, &changed, 1);
    world.hyway.changed_maps.insert(language, map);
}

#[given(expr = "the hyway game {string} with its topic {string}")]
fn game_with_topic(world: &mut CoreWorld, game: String, topic: String) {
    world.hyway.game = file_text(&game);
    world.hyway.topic = file_text(&topic);
}

#[given(expr = "the hyway game {string} with every topic under {string}")]
fn game_with_topics(world: &mut CoreWorld, game: String, folder: String) {
    world.hyway.game = file_text(&game);
    other_topics(world, folder);
}

#[given(expr = "the hyway wrappings under {string}")]
fn wrappings(world: &mut CoreWorld, folder: String) {
    world.hyway.wrappings = hyway_texts(&folder);
}

#[given(expr = "the game's other topics under {string}")]
fn other_topics(world: &mut CoreWorld, folder: String) {
    let game = &world.hyway.game;
    let mut topics = hyway_texts(&folder);
    topics.retain(|text| text != game);
    world.hyway.topics = topics;
}
