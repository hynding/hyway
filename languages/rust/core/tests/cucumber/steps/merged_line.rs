use cucumber::{given, then, when};
use hyway_core::data_structures::arrays::merged_line;

use crate::world::{join, CoreWorld};

#[given(expr = "the game line {string}")]
fn game_line(world: &mut CoreWorld, line: String) {
    world.line = line.split(',').map(|v| v.parse().ok()).collect();
}

#[when("I merge the game line")]
fn merge_game_line(world: &mut CoreWorld) {
    world.merged = merged_line(&world.line, |a, b| a == b, |a, b| a + b)
        .into_iter()
        .map(|e| e.value)
        .collect();
}

#[then(expr = "the merged game line should be {string}")]
fn merged_game_line(world: &mut CoreWorld, expected: String) {
    assert_eq!(join(&world.merged), expected);
}
