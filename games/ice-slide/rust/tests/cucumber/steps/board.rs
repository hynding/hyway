use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use cucumber::{given, then};
use game_ice_slide::{GameState, GridPoint};

use crate::parsing::{format_board, parse_board};
use crate::world::IceSlideWorld;

#[given("the board")]
fn the_board(world: &mut IceSlideWorld, step: &Step) {
    world.state = Some(GameState::from_grid(&parse_board(step)));
}

#[then("the board should be")]
fn board_should_be(world: &mut IceSlideWorld, step: &Step) {
    assert_eq!(
        format_board(&world.game().to_grid()),
        format_board(&parse_board(step))
    );
}

#[then(expr = "this board should fail with {string}")]
fn board_fails(_: &mut IceSlideWorld, message: String, step: &Step) {
    let grid = parse_board(step);
    let panic = catch_unwind(AssertUnwindSafe(|| GameState::from_grid(&grid)))
        .expect_err("the board did not fail");
    let text = panic
        .downcast_ref::<String>()
        .cloned()
        .or_else(|| panic.downcast_ref::<&str>().map(ToString::to_string));
    assert_eq!(text.as_deref(), Some(message.as_str()));
}

#[then(expr = "the board should be {int} by {int}")]
fn board_size(world: &mut IceSlideWorld, width: usize, height: usize) {
    let level = &world.game().level;
    assert_eq!((level.width, level.height), (width, height));
}

#[then(expr = "the board should have {int} rocks")]
fn rock_count(world: &mut IceSlideWorld, count: usize) {
    assert_eq!(world.game().level.rocks.len(), count);
}

#[then(expr = "the piece should be at {int},{int}")]
fn piece_at(world: &mut IceSlideWorld, x: i32, y: i32) {
    assert_eq!(world.game().piece, GridPoint { x, y });
}

#[then(expr = "the gems left should be {int}")]
fn gems_left(world: &mut IceSlideWorld, count: usize) {
    assert_eq!(world.game().gems.len(), count);
}

#[then("both boards should be the same")]
fn both_boards_same(world: &mut IceSlideWorld) {
    let [first, second] = [0, 1].map(|i| format_board(&world.compared_states[i].to_grid()));
    assert_eq!(first, second);
}
