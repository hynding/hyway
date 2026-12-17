use std::collections::VecDeque;

use cucumber::gherkin::Step;
use game_snake::{DeathReason, Direction, Event, Options, Point, Status};

/// Reads a two-column table of canonical option names and values.
pub fn parse_options(step: &Step) -> Options {
    let rows = &step.table.as_ref().expect("step needs a table").rows;
    rows.iter().fold(Options::default(), |options, row| {
        apply_option(options, &row[0], &row[1])
    })
}

fn apply_option(options: Options, name: &str, value: &str) -> Options {
    match name {
        "width" => Options {
            width: value.parse().expect("width"),
            ..options
        },
        "height" => Options {
            height: value.parse().expect("height"),
            ..options
        },
        "wrap" => Options {
            wrap: value == "true",
            ..options
        },
        "initial length" => Options {
            initial_length: value.parse().expect("initial length"),
            ..options
        },
        "points per food" => Options {
            points_per_food: value.parse().expect("points per food"),
            ..options
        },
        "input buffer" => Options {
            input_buffer: value.parse().expect("input buffer"),
            ..options
        },
        other => panic!("unknown snake option {other:?}"),
    }
}

/// Reads points written as "x,y x,y".
pub fn parse_points(text: &str) -> VecDeque<Point> {
    text.split(' ')
        .map(|pair| {
            let (x, y) = pair.split_once(',').expect("point as x,y");
            Point {
                x: x.parse().expect("x"),
                y: y.parse().expect("y"),
            }
        })
        .collect()
}

/// Writes points in the same notation as `parse_points`.
pub fn format_points<'a>(points: impl IntoIterator<Item = &'a Point>) -> String {
    points
        .into_iter()
        .map(|p| format!("{},{}", p.x, p.y))
        .collect::<Vec<_>>()
        .join(" ")
}

pub fn parse_directions(text: &str) -> Vec<Direction> {
    text.split(',').map(parse_direction).collect()
}

fn parse_direction(name: &str) -> Direction {
    match name {
        "up" => Direction::Up,
        "down" => Direction::Down,
        "left" => Direction::Left,
        "right" => Direction::Right,
        other => panic!("unknown direction {other:?}"),
    }
}

pub fn direction_name(direction: Direction) -> &'static str {
    match direction {
        Direction::Up => "up",
        Direction::Down => "down",
        Direction::Left => "left",
        Direction::Right => "right",
    }
}

/// Canonical event name used in scenarios, e.g. "spawn food".
pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Move { .. } => "move",
        Event::Eat { .. } => "eat",
        Event::SpawnFood { .. } => "spawn food",
        Event::Die { .. } => "die",
        Event::Win => "win",
    }
}

/// Canonical status name used in scenarios.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Ready => "ready",
        Status::Playing => "playing",
        Status::Paused => "paused",
        Status::Won => "won",
        Status::Lost => "lost",
    }
}

/// Canonical death reason used in scenarios.
pub fn death_reason_name(reason: Option<DeathReason>) -> &'static str {
    match reason {
        Some(DeathReason::Wall) => "wall",
        Some(DeathReason::SelfCollision) => "self",
        None => "none",
    }
}
