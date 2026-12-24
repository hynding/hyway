use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_snake::{GameState, Point};
use hyway_core::math::random::SeededRng;

use crate::parsing::{
    death_reason_name, direction_name, event_name, grid_point_text, parse_direction,
    parse_grid_point, parse_options, status_name,
};
use crate::world::SnakeWorld;

#[given("the options")]
fn the_options(world: &mut SnakeWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given(expr = "a new game with seed {int}")]
fn a_new_game_with_seed_seed(world: &mut SnakeWorld, seed: u64) {
    world.random = Some(SeededRng::new(seed));
    let random = world
        .random
        .as_mut()
        .expect("no random: add a step that sets it");
    let (state, reported) = GameState::new(world.options, random);
    world.state = Some(state);
    world.events = reported;
}

#[given("the game has started")]
fn the_game_has_started(world: &mut SnakeWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.start();
}

#[given("the game is paused")]
fn the_game_is_paused(world: &mut SnakeWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.toggle_pause();
}

#[when("I toggle pause")]
fn i_toggle_pause(world: &mut SnakeWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.toggle_pause();
}

#[when("the game ticks")]
fn the_game_ticks(world: &mut SnakeWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    let random = world
        .random
        .as_mut()
        .expect("no random: add a step that sets it");
    world.events = game.tick(random);
}

#[when(expr = "the game ticks {int} times")]
fn the_game_ticks_times_times(world: &mut SnakeWorld, times: usize) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    let random = world
        .random
        .as_mut()
        .expect("no random: add a step that sets it");
    for _ in 0..times {
        world.events = game.tick(random);
    }
}

#[when(expr = "I turn {string}")]
fn i_turn_directions(world: &mut SnakeWorld, directions_text: String) {
    let directions = directions_text
        .split(',')
        .map(parse_direction)
        .collect::<Vec<_>>();
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    for turn in directions {
        game.set_direction(turn);
    }
}

#[given(expr = "I have turned {string}")]
fn i_have_turned_directions(world: &mut SnakeWorld, directions_text: String) {
    let directions = directions_text
        .split(',')
        .map(parse_direction)
        .collect::<Vec<_>>();
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    for turn in directions {
        game.set_direction(turn);
    }
}

#[given(expr = "the snake is at {string}")]
fn the_snake_is_at_points(world: &mut SnakeWorld, points_text: String) {
    let points = points_text
        .split(' ')
        .map(parse_grid_point)
        .collect::<Vec<_>>();
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.snake = points.into_iter().collect();
}

#[given(expr = "the food is at {int},{int}")]
fn the_food_is_at_x_y(world: &mut SnakeWorld, x: i32, y: i32) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.food = Some(Point { x, y });
}

#[given(expr = "the tick interval is {int} ms")]
fn the_tick_interval_is_expected_ms(world: &mut SnakeWorld, expected: u32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.tick_interval_ms(), expected);
}

#[then(expr = "the tick interval should be {int} ms")]
fn the_tick_interval_should_be_expected_ms(world: &mut SnakeWorld, expected: u32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.tick_interval_ms(), expected);
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut SnakeWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}

#[then(expr = "the death reason should be {string}")]
fn the_death_reason_should_be_expected(world: &mut SnakeWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.death_reason.map_or("none", death_reason_name),
        expected
    );
}

#[then(expr = "the score should be {int}")]
fn the_score_should_be_expected(world: &mut SnakeWorld, expected: u32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.score, expected);
}

#[then(expr = "the direction should be {string}")]
fn the_direction_should_be_expected(world: &mut SnakeWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(direction_name(game.direction), expected);
}

#[then(expr = "the snake should be at {string}")]
fn the_snake_should_be_at_points(world: &mut SnakeWorld, points: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.snake
            .iter()
            .copied()
            .map(grid_point_text)
            .collect::<Vec<_>>()
            .join(" "),
        points
    );
}

#[then("the food should not be on the snake")]
fn the_food_should_not_be_on_the_snake(world: &mut SnakeWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let food = game.food.expect("food is nothing");
    assert!(!game.snake.contains(&food));
}

#[then(expr = "the queued turns should be {string}")]
fn the_queued_turns_should_be_directions(world: &mut SnakeWorld, directions: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.input_queue
            .iter()
            .copied()
            .map(direction_name)
            .collect::<Vec<_>>()
            .join(","),
        directions
    );
}

#[then("no turn should be queued")]
fn no_turn_should_be_queued(world: &mut SnakeWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game.input_queue.is_empty());
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut SnakeWorld, expected: String) {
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
fn the_events_should_include_expected(world: &mut SnakeWorld, expected: String) {
    let events = &world.events;
    assert!(events
        .iter()
        .copied()
        .any(|each| event_name(each) == expected));
}

#[then("there should be no events")]
fn there_should_be_no_events(world: &mut SnakeWorld) {
    let events = &world.events;
    assert_eq!(events.as_slice(), []);
}
