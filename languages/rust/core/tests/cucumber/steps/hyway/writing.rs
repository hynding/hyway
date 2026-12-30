use cucumber::{then, when};
use hyway_core::hyway::hyway_feature_text;

use super::parsing::{file_text, parse_language};
use crate::world::CoreWorld;

#[when(expr = "I write the feature of the hyway topic for {string}")]
fn write_feature(world: &mut CoreWorld, languages: String) {
    let languages: Vec<_> = languages.split(',').map(parse_language).collect();
    world.text = hyway_feature_text(&world.hyway.topic, &languages).expect("the topic can be read");
}

#[then(expr = "the written text should be the file {string}")]
fn text_is_file(world: &mut CoreWorld, file: String) {
    assert_eq!(world.text, file_text(&file));
}
