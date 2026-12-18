use std::collections::VecDeque;

use cucumber::World;
use hyway_core::data_formats::json::JsonValue;
use hyway_core::data_structures::grids::GridPoint;
use hyway_core::math::geometry::Direction;
use hyway_core::math::random::SeededRng;

#[derive(Debug, Default, World)]
pub struct CoreWorld {
    pub line: Vec<Option<i64>>,
    pub merged: Vec<i64>,
    pub rngs: Vec<SeededRng>,
    pub direction: Option<Direction>,
    pub queue: VecDeque<Direction>,
    pub point: Option<GridPoint>,
    pub boolean: bool,
    pub integer: i64,
    pub text: String,
    pub data_formats: DataFormatsState,
}

/// Scenario state for the data format steps: the options given and the outcome of the last action.
#[derive(Debug, Default)]
pub struct DataFormatsState {
    pub options: Vec<(String, String)>,
    pub outcome: Option<Outcome>,
}

/// What parsing, writing or converting gave: a value, a text, or the failure's message.
#[derive(Debug)]
pub enum Outcome {
    Value(JsonValue),
    Text(String),
    Failure(String),
}

pub fn parse_direction(name: &str) -> Direction {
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

pub fn join<T: ToString>(items: impl IntoIterator<Item = T>) -> String {
    items
        .into_iter()
        .map(|i| i.to_string())
        .collect::<Vec<_>>()
        .join(",")
}
