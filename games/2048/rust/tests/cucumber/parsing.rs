use cucumber::gherkin::Step;
use game_2048::{Direction, Event, Options, Status};

const EMPTY_CELL: &str = ".";

/// Reads a board table where "." is an empty cell.
pub fn parse_board(step: &Step) -> Vec<Vec<u32>> {
    table_rows(step)
        .iter()
        .map(|row| {
            row.iter()
                .map(|cell| {
                    if cell == EMPTY_CELL {
                        0
                    } else {
                        cell.parse().expect("tile value")
                    }
                })
                .collect()
        })
        .collect()
}

/// Writes a board in the same notation, so failures read like the scenario.
pub fn format_board(grid: &[Vec<u32>]) -> String {
    grid.iter()
        .map(|row| {
            row.iter()
                .map(|&v| {
                    if v == 0 {
                        EMPTY_CELL.to_string()
                    } else {
                        v.to_string()
                    }
                })
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// Reads a two-column table of canonical option names and values.
pub fn parse_options(step: &Step) -> Options {
    table_rows(step)
        .iter()
        .fold(Options::default(), |options, row| {
            apply_option(options, &row[0], &row[1])
        })
}

fn apply_option(options: Options, name: &str, value: &str) -> Options {
    match name {
        "size" => Options {
            size: value.parse().expect("size"),
            ..options
        },
        "target" => Options {
            target: value.parse().expect("target"),
            ..options
        },
        "four chance" => Options {
            four_chance: value.parse().expect("four chance"),
            ..options
        },
        "start tiles" => Options {
            start_tiles: value.parse().expect("start tiles"),
            ..options
        },
        "extra start tiles" => Options {
            extra_start_tiles: value.parse().expect("extra start tiles"),
            ..options
        },
        "random start tiles" => Options {
            random_start_tiles: value == "true",
            ..options
        },
        other => panic!("unknown 2048 option {other:?}"),
    }
}

fn table_rows(step: &Step) -> &[Vec<String>] {
    &step.table.as_ref().expect("step needs a table").rows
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

/// Canonical event name used in scenarios, e.g. "spawn".
pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Move { .. } => "move",
        Event::Merge { .. } => "merge",
        Event::Spawn { .. } => "spawn",
    }
}

/// Canonical status name used in scenarios.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
        Status::Lost => "lost",
    }
}
