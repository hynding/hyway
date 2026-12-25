use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_ice_slide::{GameState, GridPoint};
use hyway_core::math::random::SeededRng;

use crate::parsing::{
    direction_name, event_name, parse_cell_table, parse_direction, parse_options, refusal_message,
    status_name,
};
use crate::world::IceSlideWorld;

#[given("the options")]
fn the_options(world: &mut IceSlideWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given("the board")]
fn the_board(world: &mut IceSlideWorld, step: &Step) {
    let board = parse_cell_table(step);
    world.state = Some(GameState::from_grid(&board));
}

#[when(expr = "I start a new game with seed {int}")]
fn i_start_a_new_game_with_seed_seed(world: &mut IceSlideWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I start two new games with seed {int}")]
fn i_start_two_new_games_with_seed_seed(world: &mut IceSlideWorld, seed: u64) {
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    world.earlier_board = Some(game.grid());
    world.state = Some(GameState::new(world.options, &mut SeededRng::new(seed)));
}

#[when(expr = "I slide {string}")]
fn i_slide_direction(world: &mut IceSlideWorld, direction_text: String) {
    let direction = parse_direction(&direction_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.slide(direction);
}

#[when("I restart the level")]
fn i_restart_the_level(world: &mut IceSlideWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.restart();
}

#[when("I follow the solution")]
fn i_follow_the_solution(world: &mut IceSlideWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    let solution = game.solution().expect("solution is nothing");
    for step in solution {
        world.events = game.slide(step);
    }
}

#[then(expr = "a new game should fail with {string}")]
fn a_new_game_should_fail_with_message(world: &mut IceSlideWorld, message: String) {
    assert_eq!(
        refusal_message(|| GameState::new(world.options, &mut SeededRng::new(0))),
        message
    );
}

#[then(expr = "this board should fail with {string}")]
fn this_board_should_fail_with_message(_: &mut IceSlideWorld, message: String, step: &Step) {
    let board = parse_cell_table(step);
    assert_eq!(refusal_message(|| GameState::from_grid(&board)), message);
}

#[then("the board should be")]
fn the_board_should_be(world: &mut IceSlideWorld, step: &Step) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let board = parse_cell_table(step);
    assert_eq!(game.grid(), board);
}

#[then("both boards should be the same")]
fn both_boards_should_be_the_same(world: &mut IceSlideWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let earlier_board = world
        .earlier_board
        .as_ref()
        .expect("no earlier board: add a step that sets it");
    assert_eq!(game.grid(), *earlier_board);
}

#[then(expr = "the board should be {int} by {int}")]
fn the_board_should_be_columns_by_rows(world: &mut IceSlideWorld, columns: usize, rows: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.level.width, columns);
    assert_eq!(game.level.height, rows);
}

#[then(expr = "the board should have {int} rocks")]
fn the_board_should_have_count_rocks(world: &mut IceSlideWorld, count: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.level.rocks.len(), count);
}

#[then(expr = "the piece should be at {int},{int}")]
fn the_piece_should_be_at_x_y(world: &mut IceSlideWorld, x: i32, y: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.piece, GridPoint { x, y });
}

#[then(expr = "the gems left should be {int}")]
fn the_gems_left_should_be_count(world: &mut IceSlideWorld, count: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.gems.len(), count);
}

#[then("nothing should have moved")]
fn nothing_should_have_moved(world: &mut IceSlideWorld) {
    let events = &world.events;
    assert_eq!(events.as_slice(), []);
}

#[then(expr = "the moves should be {int}")]
fn the_moves_should_be_expected(world: &mut IceSlideWorld, expected: u32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.moves, expected);
}

#[then("the moves should equal the par")]
fn the_moves_should_equal_the_par(world: &mut IceSlideWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.par,
        Some(usize::try_from(game.moves).expect("the number fits in a usize"))
    );
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut IceSlideWorld, expected: String) {
    let events = &world.events;
    assert_eq!(
        events
            .iter()
            .copied()
            .map(event_name)
            .collect::<Vec<_>>()
            .join(","),
        expected
    );
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut IceSlideWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}

#[then(expr = "the par should be {int}")]
fn the_par_should_be_expected(world: &mut IceSlideWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.par, Some(expected));
}

#[then(expr = "the solution should be {string}")]
fn the_solution_should_be_directions(world: &mut IceSlideWorld, directions: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.solution().map_or("none".to_string(), |found| found
            .iter()
            .copied()
            .map(direction_name)
            .collect::<Vec<_>>()
            .join(",")),
        directions
    );
}

#[then(expr = "the hint should be {string}")]
fn the_hint_should_be_expected(world: &mut IceSlideWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.hint().map_or("none", direction_name), expected);
}

#[then("the level should have no solution")]
fn the_level_should_have_no_solution(world: &mut IceSlideWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.solution().is_none());
    assert!(game.par.is_none());
}
