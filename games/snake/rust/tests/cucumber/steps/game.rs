use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_snake::GameState;
use hyway_core::math::random::SeededRng;

use crate::parsing::{death_reason_name, parse_options, status_name};
use crate::world::SnakeWorld;

#[given("the options")]
fn the_options(world: &mut SnakeWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given(expr = "a new game with seed {int}")]
fn new_game(world: &mut SnakeWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)).0);
}

#[given("the game has started")]
fn game_started(world: &mut SnakeWorld) {
    world.game_mut().start();
}

#[given("the game is paused")]
fn game_paused(world: &mut SnakeWorld) {
    world.game_mut().toggle_pause();
}

#[when("I toggle pause")]
fn toggle_pause(world: &mut SnakeWorld) {
    world.game_mut().toggle_pause();
}

#[then(expr = "the status should be {string}")]
fn status_should_be(world: &mut SnakeWorld, status: String) {
    assert_eq!(status_name(world.game().status), status);
}

#[then(expr = "the death reason should be {string}")]
fn death_reason_should_be(world: &mut SnakeWorld, reason: String) {
    assert_eq!(death_reason_name(world.game().death_reason), reason);
}

#[then(expr = "the score should be {int}")]
fn score_should_be(world: &mut SnakeWorld, score: u32) {
    assert_eq!(world.game().score, score);
}

#[given(expr = "the tick interval is {int} ms")]
#[then(expr = "the tick interval should be {int} ms")]
fn tick_interval(world: &mut SnakeWorld, interval: u32) {
    assert_eq!(world.game().tick_interval_ms(), interval);
}
