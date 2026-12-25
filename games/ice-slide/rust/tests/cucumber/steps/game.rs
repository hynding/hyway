use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_ice_slide::GameState;
use hyway_core::math::random::SeededRng;

use crate::parsing::parse_options;
use crate::world::IceSlideWorld;

#[given("the options")]
fn the_options(world: &mut IceSlideWorld, step: &Step) {
    world.options = parse_options(step);
}

#[when(expr = "I start a new game with seed {int}")]
fn new_game(world: &mut IceSlideWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I start two new games with seed {int}")]
fn two_new_games(world: &mut IceSlideWorld, seed: u64) {
    world.compared_states = [seed, seed]
        .map(|seed| GameState::new(world.options, &mut SeededRng::new(seed)))
        .to_vec();
}

#[then(expr = "a new game should fail with {string}")]
fn new_game_fails(world: &mut IceSlideWorld, message: String) {
    let options = world.options;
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
