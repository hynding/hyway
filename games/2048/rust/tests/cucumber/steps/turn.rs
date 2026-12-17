use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_2048::{GameState, MoveResult, SeededRng};

use crate::parsing::{event_name, parse_direction, parse_options};
use crate::world::Game2048World;

#[given("the options")]
fn the_options(world: &mut Game2048World, step: &Step) {
    world.options = parse_options(step);
}

fn new_game(world: &Game2048World, seed: u64) -> GameState {
    GameState::new(&mut SeededRng::new(seed), world.options, 0).0
}

#[when(expr = "I start a new game with seed {int}")]
fn start_new_game(world: &mut Game2048World, seed: u64) {
    let (state, events) = GameState::new(&mut SeededRng::new(seed), world.options, 0);
    world.state = Some(state);
    world.last_result = Some(MoveResult {
        moved: true,
        score_gained: 0,
        events,
    });
}

#[when(expr = "I start two new games with seed {int}")]
fn start_two_new_games(world: &mut Game2048World, seed: u64) {
    world.compared_states = vec![new_game(world, seed), new_game(world, seed)];
}

#[when(expr = "I slide {string}")]
fn slide(world: &mut Game2048World, direction: String) {
    let result = world.game_mut().slide(parse_direction(&direction));
    world.last_result = Some(result);
}

#[when(expr = "I move {string} with seed {int}")]
fn move_with_seed(world: &mut Game2048World, direction: String, seed: u64) {
    let result = world
        .game_mut()
        .apply_move(parse_direction(&direction), &mut SeededRng::new(seed));
    world.last_result = Some(result);
}

#[then("nothing should have moved")]
fn nothing_moved(world: &mut Game2048World) {
    assert!(!world.result().moved);
}

#[then("the board should have changed")]
fn board_changed(world: &mut Game2048World) {
    assert!(world.result().moved);
}

#[then(expr = "the score gained should be {int}")]
fn score_gained(world: &mut Game2048World, score: u32) {
    assert_eq!(world.result().score_gained, score);
}

#[then(expr = "the events should be {string}")]
fn events_should_be(world: &mut Game2048World, names: String) {
    assert_eq!(
        world
            .events()
            .iter()
            .map(event_name)
            .collect::<Vec<_>>()
            .join(","),
        names
    );
}

#[then(expr = "the events should include {string}")]
fn events_should_include(world: &mut Game2048World, name: String) {
    assert!(
        world.events().iter().any(|e| event_name(e) == name),
        "no {name:?} event"
    );
}
