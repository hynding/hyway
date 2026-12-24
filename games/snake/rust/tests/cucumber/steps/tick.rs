use cucumber::{given, then, when};
use hyway_core::math::random::SeededRng;

use crate::parsing::{direction_name, event_name, parse_directions};
use crate::world::SnakeWorld;

// Food placement after eating is random; a fixed seed keeps runs repeatable.
const TICK_SEED: u64 = 1;

fn tick_times(world: &mut SnakeWorld, count: usize) {
    let mut rng = SeededRng::new(TICK_SEED);
    for _ in 0..count {
        world.events = world.game_mut().tick(&mut rng);
    }
}

#[when("the game ticks")]
fn game_ticks(world: &mut SnakeWorld) {
    tick_times(world, 1);
}

#[when(expr = "the game ticks {int} times")]
fn game_ticks_times(world: &mut SnakeWorld, count: usize) {
    tick_times(world, count);
}

#[given(expr = "I have turned {string}")]
#[when(expr = "I turn {string}")]
fn turn(world: &mut SnakeWorld, directions: String) {
    for direction in parse_directions(&directions) {
        world.game_mut().set_direction(direction);
    }
}

#[then(expr = "the direction should be {string}")]
fn direction_should_be(world: &mut SnakeWorld, direction: String) {
    assert_eq!(direction_name(world.game().direction), direction);
}

#[then(expr = "the queued turns should be {string}")]
fn queued_turns(world: &mut SnakeWorld, directions: String) {
    let queued: Vec<_> = world
        .game()
        .input_queue
        .iter()
        .map(|&d| direction_name(d))
        .collect();
    assert_eq!(queued.join(","), directions);
}

#[then("no turn should be queued")]
fn no_turn_queued(world: &mut SnakeWorld) {
    assert!(world.game().input_queue.is_empty());
}

#[then(expr = "the events should be {string}")]
fn events_should_be(world: &mut SnakeWorld, names: String) {
    assert_eq!(
        world
            .events
            .iter()
            .map(event_name)
            .collect::<Vec<_>>()
            .join(","),
        names
    );
}

#[then(expr = "the events should include {string}")]
fn events_should_include(world: &mut SnakeWorld, name: String) {
    assert!(
        world.events.iter().any(|e| event_name(e) == name),
        "no {name:?} event"
    );
}

#[then("there should be no events")]
fn no_events(world: &mut SnakeWorld) {
    assert_eq!(world.events, [] as [game_snake::Event; 0]);
}
