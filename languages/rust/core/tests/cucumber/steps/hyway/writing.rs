use cucumber::gherkin::Step;
use cucumber::{then, when};
use hyway_core::hyway::{
    hyway_bindings_code, hyway_engine_code, hyway_engine_types_code, hyway_feature_text,
    hyway_file_code, hyway_item_code, hyway_parsing_code, hyway_runner_code, hyway_steps_code,
    hyway_world_code, HywayError,
};

use super::parsing::{file_text, parse_language, parse_sources};
use super::unlaid_text::unlaid_text;
use crate::steps::docstring::docstring;
use crate::world::CoreWorld;

fn item_code(world: &CoreWorld, phrase: &str, language: &str) -> Result<String, HywayError> {
    let sources = parse_sources(&world.hyway);
    hyway_item_code(&sources, phrase, parse_language(language))
}

fn file_code(world: &CoreWorld, language: &str) -> Result<String, HywayError> {
    hyway_file_code(&parse_sources(&world.hyway), parse_language(language))
}

/// The part of a game's tests or adapters a scenario names, written in the language.
fn test_part(world: &CoreWorld, part: &str, language: &str) -> Result<String, HywayError> {
    let write = match part {
        "engine" => hyway_engine_code,
        // What the engines share is TypeScript's alone, as the bindings are Rust's.
        "interface" => |sources: &_, _| hyway_engine_types_code(sources),
        "bindings" => |sources: &_, _| hyway_bindings_code(sources),
        "steps" => hyway_steps_code,
        "parsing" => hyway_parsing_code,
        "world" => hyway_world_code,
        "runner" => hyway_runner_code,
        other => panic!("unknown part of a game's tests: {other}"),
    };
    write(&parse_sources(&world.hyway), parse_language(language))
}

/// Writing must have failed with the message, in which a step writes a quote as `\"`.
#[track_caller]
fn expect_failure(written: Result<String, HywayError>, message: &str) {
    assert_eq!(
        written,
        Err(HywayError {
            message: message.replace("\\\"", "\""),
        })
    );
}

/// The text without the indentation all its lines share, which the parser of the scenarios takes
/// out of a doc string too.
fn outdented_text(text: &str) -> String {
    let lines = || text.lines().filter(|line| !line.trim().is_empty());
    let indent = lines()
        .map(|line| line.len() - line.trim_start().len())
        .min();
    let outdented = text
        .split('\n')
        .map(|line| line.get(indent.unwrap_or(0)..).unwrap_or(""));
    outdented.collect::<Vec<_>>().join("\n")
}

#[when(expr = "I write the feature of the hyway topic for {string}")]
fn write_feature(world: &mut CoreWorld, languages: String) {
    let languages: Vec<_> = languages.split(',').map(parse_language).collect();
    world.text = hyway_feature_text(&world.hyway.topic, &languages).expect("the topic can be read");
}

#[when(expr = "I write the hyway item {string} in {word}")]
fn write_item(world: &mut CoreWorld, phrase: String, language: String) {
    world.text = item_code(world, &phrase, &language).expect("the item can be written");
}

#[when(expr = "I write the hyway file in {word}")]
fn write_file(world: &mut CoreWorld, language: String) {
    world.text = file_code(world, &language).expect("the file can be written");
}

#[when(expr = "I write the game's {word} in {word}")]
fn write_part(world: &mut CoreWorld, part: String, language: String) {
    world.text = test_part(world, &part, &language).expect("the part can be written");
}

#[then(expr = "writing the game's {word} in {word} should fail with {string}")]
fn part_fails(world: &mut CoreWorld, part: String, language: String, message: String) {
    expect_failure(test_part(world, &part, &language), &message);
}

#[then(expr = "writing the hyway item {string} in {word} should fail with {string}")]
fn item_fails(world: &mut CoreWorld, phrase: String, language: String, message: String) {
    expect_failure(item_code(world, &phrase, &language), &message);
}

#[then(expr = "writing the hyway file in {word} should fail with {string}")]
fn file_fails(world: &mut CoreWorld, language: String, message: String) {
    expect_failure(file_code(world, &language), &message);
}

#[then(expr = "the written text should be the file {string}")]
fn text_is_file(world: &mut CoreWorld, file: String) {
    assert_eq!(world.text, file_text(&file));
}

#[then("the written text should be:")]
fn text_is(world: &mut CoreWorld, step: &Step) {
    assert_eq!(outdented_text(&world.text), docstring(step));
}

#[then("the written text should hold:")]
fn text_holds(world: &mut CoreWorld, step: &Step) {
    let (text, held) = (&world.text, docstring(step));
    assert!(
        text.contains(held),
        "the written text does not hold:\n{held}\nIt is:\n{text}"
    );
}

#[then(expr = "the written text should name {string} in that order")]
fn text_names(world: &mut CoreWorld, names: String) {
    let text = &world.text;
    let places: Vec<_> = names.split(',').map(|name| text.find(name)).collect();
    assert!(
        places.iter().all(Option::is_some) && places.is_sorted(),
        "{names} are not in that order in:\n{text}"
    );
}

#[then(expr = "the file {string} should be the written text, whatever its layout")]
fn file_is_text(world: &mut CoreWorld, file: String) {
    assert_eq!(unlaid_text(&file_text(&file)), unlaid_text(&world.text));
}

#[then(expr = "the file {string} should hold the written text, whatever its layout")]
fn file_holds_text(world: &mut CoreWorld, file: String) {
    let text = &world.text;
    assert!(
        unlaid_text(&file_text(&file)).contains(&unlaid_text(text)),
        "{file} does not hold:\n{text}"
    );
}
