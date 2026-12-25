use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_ice_slide::{Cell, Direction, Event, Options, Status};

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
        "width" => options.width = value.parse().expect("width"),
        "height" => options.height = value.parse().expect("height"),
        "rocks" => options.rocks = value.parse().expect("rocks"),
        "gems" => options.gems = value.parse().expect("gems"),
        other => panic!("unknown option {other:?}"),
    }
}

/// Reads a cell as a scenario writes it.
pub fn parse_cell(text: &str) -> Cell {
    match text {
        "." => Cell::Ice,
        "#" => Cell::Rock,
        "*" => Cell::Gem,
        "@" => Cell::Piece,
        other => panic!("unknown cell {other:?}"),
    }
}

/// Reads the step's table, row by row, as a scenario writes each cell.
pub fn parse_cell_table(step: &Step) -> Vec<Vec<Cell>> {
    let table = step.table.as_ref().expect("the step has a table");
    table
        .rows
        .iter()
        .map(|row| row.iter().map(|text| parse_cell(text)).collect())
        .collect()
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
    }
}

/// Reads a direction as a scenario writes it.
pub fn parse_direction(text: &str) -> Direction {
    match text {
        "up" => Direction::Up,
        "down" => Direction::Down,
        "left" => Direction::Left,
        "right" => Direction::Right,
        other => panic!("unknown direction {other:?}"),
    }
}

/// Writes a direction as a scenario writes it.
pub fn direction_name(direction: Direction) -> &'static str {
    match direction {
        Direction::Up => "up",
        Direction::Down => "down",
        Direction::Left => "left",
        Direction::Right => "right",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Slide { .. } => "slide",
        Event::Collect { .. } => "collect",
        Event::Win => "win",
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
