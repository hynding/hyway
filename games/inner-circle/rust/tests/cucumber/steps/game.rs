use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_inner_circle::{Ball, GameState, ARENA_RADIUS, ARRIVING_TICKS};
use hyway_core::math::geometry::{vector_difference, vector_length};
use hyway_core::math::random::SeededRng;

use crate::parsing::{event_name, parse_options, parse_vector, refusal_message, status_name};
use crate::world::InnerCircleWorld;

#[given("the options")]
fn the_options(world: &mut InnerCircleWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given("a new game")]
fn a_new_game(world: &mut InnerCircleWorld) {
    world.random = Some(SeededRng::new(1));
    let random = world
        .random
        .as_mut()
        .expect("no random: add a step that sets it");
    let (state, reported) = GameState::new(world.options, random);
    world.state = Some(state);
    world.events = reported;
}

#[given(expr = "the player is at {string}")]
fn the_player_is_at_at(world: &mut InnerCircleWorld, at_text: String) {
    let at = parse_vector(&at_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.player = at;
}

#[given(expr = "the spot is at {string}")]
fn the_spot_is_at_at(world: &mut InnerCircleWorld, at_text: String) {
    let at = parse_vector(&at_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.spot = at;
}

#[given(expr = "a ball at {string} moving {string}")]
fn a_ball_at_at_moving_velocity(
    world: &mut InnerCircleWorld,
    at_text: String,
    velocity_text: String,
) {
    let at = parse_vector(&at_text);
    let velocity = parse_vector(&velocity_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.balls.push(Ball {
        id: game.next_id,
        at,
        velocity,
        ticks: ARRIVING_TICKS,
    });
    game.next_id += 1;
}

#[given(expr = "the spot has waited {int} ticks")]
fn the_spot_has_waited_waited_ticks(world: &mut InnerCircleWorld, waited: usize) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.spot_ticks = waited;
}

#[when(expr = "I steer {string}")]
fn i_steer_way(world: &mut InnerCircleWorld, way_text: String) {
    let way = parse_vector(&way_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.steer(way);
}

#[when(expr = "I head to {string}")]
fn i_head_to_place(world: &mut InnerCircleWorld, place_text: String) {
    let place = parse_vector(&place_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.head_to(place);
}

#[when("I toggle pause")]
fn i_toggle_pause(world: &mut InnerCircleWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.toggle_pause();
}

#[when("the game ticks")]
fn the_game_ticks(world: &mut InnerCircleWorld) {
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
fn the_game_ticks_times_times(world: &mut InnerCircleWorld, times: usize) {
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

#[then(expr = "a new game should fail with {string}")]
fn a_new_game_should_fail_with_message(world: &mut InnerCircleWorld, message: String) {
    assert_eq!(
        refusal_message(|| GameState::new(world.options, &mut SeededRng::new(0))),
        message
    );
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut InnerCircleWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}

#[then(expr = "the player should be about at {float},{float}")]
fn the_player_should_be_about_at_across_down(world: &mut InnerCircleWorld, across: f64, down: f64) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!((game.player.x - across).abs() < 0.001);
    assert!((game.player.y - down).abs() < 0.001);
}

#[then(expr = "ball {int} should be about at {string}")]
fn ball_place_should_be_about_at_expected(
    world: &mut InnerCircleWorld,
    place: usize,
    expected_text: String,
) {
    let expected = parse_vector(&expected_text);
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let found = game.balls[place];
    let found_place = found.at;
    assert!((found_place.x - expected.x).abs() < 0.001);
    assert!((found_place.y - expected.y).abs() < 0.001);
}

#[then(expr = "the number of balls should be {int}")]
fn the_number_of_balls_should_be_expected(world: &mut InnerCircleWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.balls.len(), expected);
}

#[then(expr = "the spots collected should be {int}")]
fn the_spots_collected_should_be_expected(world: &mut InnerCircleWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.collected, expected);
}

#[then(expr = "the score should be {int}")]
fn the_score_should_be_expected(world: &mut InnerCircleWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.score, expected);
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut InnerCircleWorld, expected: String) {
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
fn the_events_should_include_expected(world: &mut InnerCircleWorld, expected: String) {
    let events = &world.events;
    assert!(events
        .iter()
        .copied()
        .any(|each| event_name(each) == expected));
}

#[then("there should be no events")]
fn there_should_be_no_events(world: &mut InnerCircleWorld) {
    let events = &world.events;
    assert_eq!(events.as_slice(), []);
}

#[then("everything should be in the arena")]
fn everything_should_be_in_the_arena(world: &mut InnerCircleWorld) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    let player_offset = vector_difference(game.player, GameState::middle());
    assert!(vector_length(player_offset) < ARENA_RADIUS);
    let spot_offset = vector_difference(game.spot, GameState::middle());
    assert!(vector_length(spot_offset) < ARENA_RADIUS);
    for &ball in &game.balls {
        let ball_offset = vector_difference(ball.at, GameState::middle());
        assert!(vector_length(ball_offset) < ARENA_RADIUS);
    }
}
