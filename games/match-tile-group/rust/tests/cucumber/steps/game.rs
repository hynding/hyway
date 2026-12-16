use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_match_tile_group::{box_size, BoxSize, GameState, SeededRng, Status};

use crate::parsing::{moves_left_name, over_reason_name, parse_options, scripted_values};
use crate::world::{MatchTileGroupWorld, TestRng};

#[given("the options")]
fn the_options(world: &mut MatchTileGroupWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given(expr = "the incoming tiles are {string}")]
fn incoming_tiles(world: &mut MatchTileGroupWorld, letters: String) {
    world.rng = TestRng::Scripted {
        values: scripted_values(&letters, world.options.tile_kinds),
        next: 0,
    };
}

#[when(expr = "I start a new game with seed {int}")]
fn new_game(world: &mut MatchTileGroupWorld, seed: u64) {
    world.state = Some(GameState::new(
        world.options.clone(),
        &mut SeededRng::new(seed),
    ));
}

#[then(expr = "the status should be {string}")]
fn status_should_be(world: &mut MatchTileGroupWorld, status: String) {
    let name = match world.game().status {
        Status::Playing => "playing",
        Status::Over => "over",
    };
    assert_eq!(name, status);
}

#[then(expr = "the over reason should be {string}")]
fn over_reason_should_be(world: &mut MatchTileGroupWorld, reason: String) {
    assert_eq!(over_reason_name(world.game().over_reason), reason);
}

#[then(expr = "the score should be {int}")]
fn score_should_be(world: &mut MatchTileGroupWorld, score: u32) {
    assert_eq!(world.game().score, score);
}

#[then(expr = "the moves left should be {string}")]
fn moves_left_should_be(world: &mut MatchTileGroupWorld, moves_left: String) {
    assert_eq!(moves_left_name(world.game().moves_left), moves_left);
}

#[then(expr = "the box for a match size of {int} should be {int} by {int}")]
fn box_for_match_size(_: &mut MatchTileGroupWorld, match_size: usize, short: usize, long: usize) {
    assert_eq!(box_size(match_size), BoxSize { short, long });
}

#[then(expr = "a new game should fail with {string}")]
fn new_game_fails(world: &mut MatchTileGroupWorld, message: String) {
    let options = world.options.clone();
    let panic = catch_unwind(AssertUnwindSafe(|| {
        GameState::new(options, &mut SeededRng::new(0))
    }))
    .expect_err("the new game did not fail");
    let text = panic
        .downcast_ref::<String>()
        .cloned()
        .or_else(|| panic.downcast_ref::<&str>().map(ToString::to_string));
    assert_eq!(text.as_deref(), Some(message.as_str()));
}
