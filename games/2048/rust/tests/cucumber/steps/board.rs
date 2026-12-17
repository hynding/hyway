use cucumber::gherkin::Step;
use cucumber::{given, then};
use game_2048::GameState;

use crate::parsing::{format_board, parse_board};
use crate::world::Game2048World;

#[given("the board")]
fn the_board(world: &mut Game2048World, step: &Step) {
    world.state = Some(GameState::from_grid(&parse_board(step), world.options));
}

#[then("the board should be")]
fn board_should_be(world: &mut Game2048World, step: &Step) {
    assert_eq!(
        format_board(&world.game().to_grid()),
        format_board(&parse_board(step))
    );
}

#[then(regex = r"^the board should have (\d+) tiles?$")]
fn board_should_have_tiles(world: &mut Game2048World, count: usize) {
    assert_eq!(world.game().tiles.len(), count);
}

#[then(expr = "the board should have between {int} and {int} tiles")]
fn board_should_have_between_tiles(world: &mut Game2048World, min: usize, max: usize) {
    let count = world.game().tiles.len();
    assert!(
        (min..=max).contains(&count),
        "expected {min}..{max} tiles, got {count}"
    );
}

#[then("both boards should be the same")]
fn both_boards_same(world: &mut Game2048World) {
    let [first, second] = [0, 1].map(|i| format_board(&world.compared_states[i].to_grid()));
    assert_eq!(first, second);
}
