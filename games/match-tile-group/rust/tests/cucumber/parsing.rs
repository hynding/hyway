use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_match_tile_group::{Event, GridPoint, GridSize, Options, OverReason, Side, Status};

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
        "match size" => options.match_size = value.parse().expect("match size"),
        "tile kinds" => options.tile_kinds = value.parse().expect("tile kinds"),
        "sides" => options.sides = value.split(',').map(parse_side).collect(),
        "move limit" => {
            options.move_limit = (value != "none").then(|| value.parse().expect("move limit"));
        }
        "box matches" => options.box_matches = value == "true",
        "exploding boxes" => options.exploding_boxes = value == "true",
        "blast radius" => options.blast_radius = value.parse().expect("blast radius"),
        other => panic!("unknown option {other:?}"),
    }
}

/// Reads a side as a scenario writes it.
pub fn parse_side(text: &str) -> Side {
    match text {
        "top" => Side::Top,
        "bottom" => Side::Bottom,
        "left" => Side::Left,
        "right" => Side::Right,
        other => panic!("unknown side {other:?}"),
    }
}

/// Reads the step's table, row by row, as a scenario writes each side.
pub fn parse_side_table(step: &Step) -> Vec<Vec<Side>> {
    let table = step.table.as_ref().expect("the step has a table");
    table
        .rows
        .iter()
        .map(|row| row.iter().map(|text| parse_side(text)).collect())
        .collect()
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Over => "over",
    }
}

/// Writes an over reason as a scenario writes it.
pub fn over_reason_name(over_reason: OverReason) -> &'static str {
    match over_reason {
        OverReason::MovesSpent => "moves spent",
        OverReason::Stuck => "stuck",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Swap { .. } => "swap",
        Event::Reject { .. } => "reject",
        Event::Clear { .. } => "clear",
        Event::Drop { .. } => "drop",
        Event::Over { .. } => "over",
    }
}

/// Reads a grid point written as "x,y".
pub fn parse_grid_point(text: &str) -> GridPoint {
    let mut parts = text.split(',');
    GridPoint {
        x: parts.next().expect("x").parse().expect("x"),
        y: parts.next().expect("y").parse().expect("y"),
    }
}

/// Writes a grid point as "x,y".
pub fn grid_point_text(grid_point: GridPoint) -> String {
    format!("{},{}", grid_point.x, grid_point.y)
}

/// Writes a grid size as "width,height".
pub fn grid_size_text(grid_size: GridSize) -> String {
    format!("{},{}", grid_size.width, grid_size.height)
}

/// Reads the step's table of numbers, row by row; "." is 0.
pub fn parse_count_table(step: &Step) -> Vec<Vec<usize>> {
    let table = step.table.as_ref().expect("the step has a table");
    let read = |text: &String| match text.as_str() {
        "." => 0,
        digits => digits.parse().expect("a number or a dot"),
    };
    table
        .rows
        .iter()
        .map(|row| row.iter().map(read).collect())
        .collect()
}

/// Reads a count.
pub fn parse_count(text: &str) -> usize {
    text.trim().parse().expect("a count")
}

/// Writes a count.
pub fn count_text(count: usize) -> String {
    count.to_string()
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
