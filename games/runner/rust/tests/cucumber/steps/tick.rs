use cucumber::{given, then, when};
use game_runner::SeededRng;

use crate::parsing::{event_name, parse_actions};
use crate::world::RunnerWorld;

// Wave patterns are picked at random; a fixed seed keeps runs repeatable.
const TICK_SEED: u64 = 1;

/// Ticks `count` times and keeps every event of those ticks.
fn tick_times(world: &mut RunnerWorld, count: usize) {
    let mut rng = SeededRng::new(TICK_SEED);
    let mut events = Vec::new();
    for _ in 0..count {
        events.extend(world.game_mut().tick(&mut rng));
    }
    world.events = events;
}

#[when("the game ticks")]
fn game_ticks(world: &mut RunnerWorld) {
    tick_times(world, 1);
}

#[given(expr = "the game has ticked {int} times")]
#[when(expr = "the game ticks {int} times")]
fn game_ticks_times(world: &mut RunnerWorld, count: usize) {
    tick_times(world, count);
}

/// Sends each action in order, within the same tick.
#[given(expr = "I have pressed {string}")]
#[when(expr = "I press {string}")]
fn press(world: &mut RunnerWorld, actions: String) {
    let mut events = Vec::new();
    for action in parse_actions(&actions) {
        events.extend(world.game_mut().act(action));
    }
    world.events = events;
}

#[then(expr = "the events should be {string}")]
fn events_should_be(world: &mut RunnerWorld, names: String) {
    assert_eq!(
        world
            .events
            .iter()
            .copied()
            .map(event_name)
            .collect::<Vec<_>>()
            .join(","),
        names
    );
}

#[then(expr = "the events should include {string}")]
fn events_should_include(world: &mut RunnerWorld, name: String) {
    assert!(
        world.events.iter().any(|&e| event_name(e) == name),
        "no {name:?} event"
    );
}

#[then("there should be no events")]
fn no_events(world: &mut RunnerWorld) {
    assert_eq!(world.events, [] as [game_runner::Event; 0]);
}
