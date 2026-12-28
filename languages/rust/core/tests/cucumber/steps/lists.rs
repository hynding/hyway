use cucumber::{then, when};
use hyway_core::data_structures::arrays::{
    chunked_items, moved_items, trailing_run_length, ListMove,
};
use hyway_core::math::digits::positional_number;

use super::machine_learning::parsing::{panic_message, parse_list};
use crate::world::CoreWorld;

/// Lists of items as steps write them, with a slash between lists.
fn lists_text(lists: &[Vec<String>]) -> String {
    let written: Vec<String> = lists.iter().map(|list| list.join(",")).collect();
    written.join("/")
}

fn move_text(lists: &str, list_move: ListMove) -> String {
    let lists: Vec<Vec<String>> = lists.split('/').map(parse_list).collect();
    lists_text(&moved_items(&lists, list_move))
}

#[then(expr = "the trailing run of {string} should be {int} long")]
fn trailing_run(_world: &mut CoreWorld, items: String, length: usize) {
    assert_eq!(trailing_run_length(&parse_list(&items)), length);
}

#[when(expr = "I move {int} items from list {int} to list {int} of {string}")]
fn move_items(world: &mut CoreWorld, count: usize, from: usize, to: usize, lists: String) {
    world.text = move_text(&lists, ListMove { from, to, count });
}

#[then(
    expr = "moving {int} items from list {int} to list {int} of {string} should fail with {string}"
)]
fn move_fails(
    _world: &mut CoreWorld,
    count: usize,
    from: usize,
    to: usize,
    lists: String,
    message: String,
) {
    let actual = panic_message(|| move_text(&lists, ListMove { from, to, count }));
    assert_eq!(actual, message);
}

#[when(expr = "I chunk {string} by {int}")]
fn chunk(world: &mut CoreWorld, items: String, size: usize) {
    world.text = lists_text(&chunked_items(&parse_list(&items), size));
}

#[then(expr = "chunking {string} by {int} should fail with {string}")]
fn chunk_fails(_world: &mut CoreWorld, items: String, size: usize, message: String) {
    let actual = panic_message(|| chunked_items(&parse_list(&items), size));
    assert_eq!(actual, message);
}

#[then(expr = "the lists should be {string}")]
fn lists(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}

#[then(expr = "the digits {string} should be {int} in base {int}")]
fn number(_world: &mut CoreWorld, digits: String, expected: usize, base: usize) {
    let digits: Vec<usize> = parse_list(&digits)
        .iter()
        .map(|digit| digit.parse().expect("a digit"))
        .collect();
    assert_eq!(positional_number(&digits, base), expected);
}
