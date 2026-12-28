use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use game_runner::{GameState, Obstacle};
use hyway_core::math::random::SeededRng;

use crate::parsing::{
    event_name, movement_name, obstacle_kind_name, parse_action, parse_obstacle_kind,
    parse_options, refusal_message, status_name,
};
use crate::world::RunnerWorld;

#[given("the options")]
fn the_options(world: &mut RunnerWorld, step: &Step) {
    world.options = parse_options(step);
}

#[given("a new game")]
fn a_new_game(world: &mut RunnerWorld) {
    world.random = Some(SeededRng::new(1));
    world.state = Some(GameState::new(world.options));
}

#[given("the game has started")]
fn the_game_has_started(world: &mut RunnerWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.start();
}

#[given("the game is paused")]
fn the_game_is_paused(world: &mut RunnerWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.toggle_pause();
}

#[when("I toggle pause")]
fn i_toggle_pause(world: &mut RunnerWorld) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.toggle_pause();
}

#[given(expr = "a {string} at {int}")]
fn a_kind_at_x(world: &mut RunnerWorld, kind_text: String, x: i32) {
    let kind = parse_obstacle_kind(&kind_text);
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    let body = GameState::obstacle_body(kind, x);
    game.obstacles.push(Obstacle {
        id: game.next_id,
        kind,
        body,
        defeated: false,
        ticks: 0,
    });
    game.next_id += 1;
}

#[given(expr = "the distance is {int}")]
fn the_distance_is_units(world: &mut RunnerWorld, units: i32) {
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    game.distance = units;
}

#[when("the game ticks")]
fn the_game_ticks(world: &mut RunnerWorld) {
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
fn the_game_ticks_times_times(world: &mut RunnerWorld, times: usize) {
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

#[given(expr = "the game has ticked {int} times")]
fn the_game_has_ticked_times_times(world: &mut RunnerWorld, times: usize) {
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

#[when(expr = "I press {string}")]
fn i_press_actions(world: &mut RunnerWorld, actions_text: String) {
    let actions = actions_text
        .split(',')
        .map(parse_action)
        .collect::<Vec<_>>();
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    for pressed in actions {
        world.events = game.act(pressed);
    }
}

#[given(expr = "I have pressed {string}")]
fn i_have_pressed_actions(world: &mut RunnerWorld, actions_text: String) {
    let actions = actions_text
        .split(',')
        .map(parse_action)
        .collect::<Vec<_>>();
    let game = world
        .state
        .as_mut()
        .expect("no game: add a step that creates a new game");
    for pressed in actions {
        world.events = game.act(pressed);
    }
}

#[then(expr = "a new game should fail with {string}")]
fn a_new_game_should_fail_with_message(world: &mut RunnerWorld, message: String) {
    assert_eq!(refusal_message(|| GameState::new(world.options)), message);
}

#[then(expr = "the status should be {string}")]
fn the_status_should_be_expected(world: &mut RunnerWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(status_name(game.status), expected);
}

#[then(expr = "the death cause should be {string}")]
fn the_death_cause_should_be_expected(world: &mut RunnerWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(
        game.death_cause.map_or("none", obstacle_kind_name),
        expected
    );
}

#[then(expr = "the death ticks should be {int}")]
fn the_death_ticks_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.death_ticks, expected);
}

#[then(expr = "the distance should be {int}")]
fn the_distance_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.distance, expected);
}

#[then(expr = "the score should be {int}")]
fn the_score_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.score(), expected);
}

#[then(expr = "the speed should be {int}")]
fn the_speed_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.speed(), expected);
}

#[then(expr = "the spawn gap should be {int}")]
fn the_spawn_gap_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.spawn_gap(), expected);
}

#[then(expr = "the wave size should be {int}")]
fn the_wave_size_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.wave_size(), expected);
}

#[then(expr = "the player should be {string}")]
fn the_player_should_be_expected(world: &mut RunnerWorld, expected: String) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(movement_name(game.movement), expected);
}

#[then(expr = "the altitude should be {int}")]
fn the_altitude_should_be_expected(world: &mut RunnerWorld, expected: i32) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.altitude, expected);
}

#[then(expr = "the {string} should be defeated")]
fn the_kind_should_be_defeated(world: &mut RunnerWorld, kind_text: String) {
    let kind = parse_obstacle_kind(&kind_text);
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert!(game
        .obstacles
        .iter()
        .copied()
        .any(|obstacle| obstacle.kind == kind && obstacle.defeated));
}

#[then(expr = "the number of obstacles should be {int}")]
fn the_number_of_obstacles_should_be_expected(world: &mut RunnerWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.obstacles.len(), expected);
}

#[then(expr = "the number of shots should be {int}")]
fn the_number_of_shots_should_be_expected(world: &mut RunnerWorld, expected: usize) {
    let game = world
        .state
        .as_ref()
        .expect("no game: add a step that creates a new game");
    assert_eq!(game.projectiles.len(), expected);
}

#[then(expr = "the events should be {string}")]
fn the_events_should_be_expected(world: &mut RunnerWorld, expected: String) {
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
fn the_events_should_include_expected(world: &mut RunnerWorld, expected: String) {
    let events = &world.events;
    assert!(events
        .iter()
        .copied()
        .any(|each| event_name(each) == expected));
}

#[then("there should be no events")]
fn there_should_be_no_events(world: &mut RunnerWorld) {
    let events = &world.events;
    assert_eq!(events.as_slice(), []);
}
