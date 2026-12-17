use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_runner::GameState;

use crate::parsing::{obstacle_kind_name, parse_options, status_name};
use crate::world::RunnerWorld;

#[given("the options")]
fn the_options(world: &mut RunnerWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given("a new game")]
fn new_game(world: &mut RunnerWorld) {
    world.state = Some(GameState::new(world.options));
}

#[given("the game has started")]
fn game_started(world: &mut RunnerWorld) {
    world.game_mut().start();
}

#[given("the game is paused")]
#[when("I toggle pause")]
fn toggle_pause(world: &mut RunnerWorld) {
    world.game_mut().toggle_pause();
}

#[then(expr = "the status should be {string}")]
fn status_should_be(world: &mut RunnerWorld, status: String) {
    assert_eq!(status_name(world.game().status), status);
}

#[then(expr = "the death cause should be {string}")]
fn death_cause_should_be(world: &mut RunnerWorld, cause: String) {
    assert_eq!(obstacle_kind_name(world.game().death_cause), cause);
}

#[then(expr = "the death ticks should be {int}")]
fn death_ticks_should_be(world: &mut RunnerWorld, ticks: u32) {
    assert_eq!(world.game().death_ticks, ticks);
}

#[then(expr = "the score should be {int}")]
fn score_should_be(world: &mut RunnerWorld, score: i64) {
    assert_eq!(world.game().score, score);
}

#[then(expr = "a new game should fail with {string}")]
fn new_game_fails(world: &mut RunnerWorld, message: String) {
    let options = world.options;
    let panic = catch_unwind(AssertUnwindSafe(|| GameState::new(options)))
        .expect_err("the new game did not fail");
    let text = panic
        .downcast_ref::<String>()
        .cloned()
        .or_else(|| panic.downcast_ref::<&str>().map(ToString::to_string));
    assert_eq!(text.as_deref(), Some(message.as_str()));
}
