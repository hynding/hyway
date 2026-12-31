use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_inner_circle::{Event, Options, Status, Vector};

/// Reads a two-column table of option names and values; the rest keep their defaults.
pub fn parse_options(step: &Step) -> Options {
    let mut options = Options::default();
    for row in &step.table.as_ref().expect("the step has a table").rows {
        read_option(&mut options, &row[0], &row[1]);
    }
    options
}

fn read_option(options: &mut Options, name: &str, value: &str) {
    match name {
        "player speed" => options.player_speed = value.parse().expect("player speed"),
        "ball speed" => options.ball_speed = value.parse().expect("ball speed"),
        "ball speed step" => options.ball_speed_step = value.parse().expect("ball speed step"),
        "starting balls" => options.starting_balls = value.parse().expect("starting balls"),
        "max balls" => options.max_balls = value.parse().expect("max balls"),
        "spots per ball" => options.spots_per_ball = value.parse().expect("spots per ball"),
        other => panic!("unknown option {other:?}"),
    }
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Ready => "ready",
        Status::Playing => "playing",
        Status::Paused => "paused",
        Status::Lost => "lost",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Collect { .. } => "collect",
        Event::Arrive { .. } => "arrive",
        Event::Lose { .. } => "lose",
    }
}

/// Reads a vector written as "x,y".
pub fn parse_vector(text: &str) -> Vector {
    let mut parts = text.split(',');
    Vector {
        x: parts.next().expect("x").parse().expect("x"),
        y: parts.next().expect("y").parse().expect("y"),
    }
}

/// Gives the message that making something is refused with.
pub fn refusal_message<Made>(make: impl FnOnce() -> Made) -> String {
    let Err(refusal) = catch_unwind(AssertUnwindSafe(make)) else {
        panic!("nothing was refused");
    };
    refusal
        .downcast_ref::<String>()
        .cloned()
        .or_else(|| refusal.downcast_ref::<&str>().map(ToString::to_string))
        .expect("a refusal has a message")
}
