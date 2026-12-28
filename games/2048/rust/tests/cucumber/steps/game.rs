use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_2048::GameState;
use hyway_core::math::random::SeededRng;

use crate::parsing::{event_name, parse_count_table, parse_direction, parse_options, status_name};
use crate::world::Game2048World;

#[given("the options")]
fn the_options(world: &mut Game2048World, step: &Step) {
    world.options = parse_options(step);
}

#[given("the board")]
fn the_board(world: &mut Game2048World, step: &Step) {
    let board = parse_count_table(step);
    world.state = Some(GameState::from_board(&board, world.options));
}

#[when(expr = "I start a new game with seed {int}")]
fn i_start_a_new_game_with_seed_seed(world: &mut Game2048World, seed: u64) {
    let (state, reported) = GameState::new(world.options, &mut SeededRng::new(seed));
    world.state = Some(state);
    world.events = reported;
}

#[when(expr = "I start two new games with seed {int}")]
fn i_start_two_new_games_with_seed_seed(world: &mut Game2048World, seed: u64) {
    let (state, reported) = GameState::new(world.options, &mut SeededRng::new(seed));
    world.state = Some(state);
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    world.events = reported;
    world.earlier_board = Some(game.board());
    let (state, reported) = GameState::new(world.options, &mut SeededRng::new(seed));
    world.state = Some(state);
    world.events = reported;
}

#[when(expr = "I slide {string}")]
fn i_slide_direction(world: &mut Game2048World, direction_text: String) {
    let direction = parse_direction(&direction_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.slide(direction);
}

#[when(expr = "I move {string} with seed {int}")]
fn i_move_direction_with_seed_seed(world: &mut Game2048World, direction_text: String, seed: u64) {
    let direction = parse_direction(&direction_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.apply_move(direction, &mut SeededRng::new(seed));
}

#[when("I continue the game")]
fn i_continue_the_game(world: &mut Game2048World) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.continue_game();
}

#[when(expr = "I play again with seed {int}")]
fn i_play_again_with_seed_seed(world: &mut Game2048World, seed: u64) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    world.events = game.play_again(&mut SeededRng::new(seed));
}

#[then("the board should be")]
fn the_board_should_be(world: &mut Game2048World, step: &Step) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let expected = parse_count_table(step);
    assert_eq!(game.board(), expected);
}

#[then("both boards should be the same")]
fn both_boards_should_be_the_same(world: &mut Game2048World) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let earlier_board = world
        .earlier_board
        .as_ref()
        .expect("no earlier board: add a step that sets it");
    assert_eq!(game.board(), *earlier_board);
}

#[then(expr = "the board should have {int} tile(s)")]
fn the_board_should_have_count_tile_s(world: &mut Game2048World, count: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.tiles.len(), count);
}

#[then(expr = "the board should have between {int} and {int} tiles")]
fn the_board_should_have_between_least_and_most_tiles(
    world: &mut Game2048World,
    least: usize,
    most: usize,
) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!((least..=most).contains(&game.tiles.len()));
}

#[then("nothing should have moved")]
fn nothing_should_have_moved(world: &mut Game2048World) {
    let events = &world.events;
    assert_eq!(events.as_slice(), []);
}

#[then("the board should have changed")]
fn the_board_should_have_changed(world: &mut Game2048World) {
    let events = &world.events;
    assert_ne!(events.as_slice(), []);
}

#[then(expr = "the score should be {int}")]
fn the_score_should_be_expected(world: &mut Game2048World, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.score, expected);
}

#[then(expr = "the best score should be {int}")]
fn the_best_score_should_be_expected(world: &mut Game2048World, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.best, expected);
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut Game2048World, expected: String) {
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

#[then(expr = "the events should include {string}")]
fn the_events_should_include_expected(world: &mut Game2048World, expected: String) {
    let events = &world.events;
    assert!(events
        .iter()
        .copied()
        .any(|each| event_name(each) == expected));
}

#[then("no move should be possible")]
fn no_move_should_be_possible(world: &mut Game2048World) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(!game.can_move());
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut Game2048World, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}
