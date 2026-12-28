use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_runner::{Action, Event, Movement, ObstacleKind, Options, Status};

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
        "base speed" => options.base_speed = value.parse().expect("base speed"),
        "max speed" => options.max_speed = value.parse().expect("max speed"),
        "speed step" => options.speed_step = value.parse().expect("speed step"),
        "level distance" => options.level_distance = value.parse().expect("level distance"),
        "base spawn gap" => options.base_spawn_gap = value.parse().expect("base spawn gap"),
        "min spawn gap" => options.min_spawn_gap = value.parse().expect("min spawn gap"),
        "spawn gap step" => options.spawn_gap_step = value.parse().expect("spawn gap step"),
        "max wave size" => options.max_wave_size = value.parse().expect("max wave size"),
        "levels per wave size" => {
            options.levels_per_wave_size = value.parse().expect("levels per wave size");
        }
        "action buffer ticks" => {
            options.action_buffer_ticks = value.parse().expect("action buffer ticks");
        }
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

/// Reads an action as a scenario writes it.
pub fn parse_action(text: &str) -> Action {
    match text {
        "jump" => Action::Jump,
        "slide" => Action::Slide,
        "shoot" => Action::Shoot,
        "kick" => Action::Kick,
        other => panic!("unknown action {other:?}"),
    }
}

/// Reads an obstacle kind as a scenario writes it.
pub fn parse_obstacle_kind(text: &str) -> ObstacleKind {
    match text {
        "hurdle" => ObstacleKind::Hurdle,
        "beam" => ObstacleKind::Beam,
        "drone" => ObstacleKind::Drone,
        "brute" => ObstacleKind::Brute,
        other => panic!("unknown obstacle kind {other:?}"),
    }
}

/// Writes an obstacle kind as a scenario writes it.
pub fn obstacle_kind_name(obstacle_kind: ObstacleKind) -> &'static str {
    match obstacle_kind {
        ObstacleKind::Hurdle => "hurdle",
        ObstacleKind::Beam => "beam",
        ObstacleKind::Drone => "drone",
        ObstacleKind::Brute => "brute",
    }
}

/// Writes a movement as a scenario writes it.
pub fn movement_name(movement: Movement) -> &'static str {
    match movement {
        Movement::Running => "running",
        Movement::Jumping => "jumping",
        Movement::Falling => "falling",
        Movement::Sliding => "sliding",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Jump => "jump",
        Event::Land => "land",
        Event::Slide => "slide",
        Event::Shoot { .. } => "shoot",
        Event::Kick => "kick",
        Event::Defeat { .. } => "defeat",
        Event::Spawn { .. } => "spawn",
        Event::Die { .. } => "die",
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
