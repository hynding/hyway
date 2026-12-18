use cucumber::gherkin::Step;
use game_ice_slide::{Cell, Direction, Event, Options, Status};

const CELL_SYMBOLS: [(Cell, &str); 4] = [
    (Cell::Ice, "."),
    (Cell::Rock, "#"),
    (Cell::Gem, "*"),
    (Cell::Piece, "@"),
];

fn table_rows(step: &Step) -> &[Vec<String>] {
    &step.table.as_ref().expect("a table").rows
}

fn parse_cell(symbol: &str) -> Cell {
    CELL_SYMBOLS
        .iter()
        .find(|(_, text)| *text == symbol)
        .map_or_else(|| panic!("unknown cell \"{symbol}\""), |&(cell, _)| cell)
}

fn cell_symbol(cell: Cell) -> &'static str {
    CELL_SYMBOLS
        .iter()
        .find(|(kind, _)| *kind == cell)
        .map(|&(_, symbol)| symbol)
        .expect("every cell has a symbol")
}

/// Reads a board table: "@" piece, "#" rock, "*" gem, "." ice.
pub fn parse_board(step: &Step) -> Vec<Vec<Cell>> {
    table_rows(step)
        .iter()
        .map(|row| row.iter().map(|symbol| parse_cell(symbol)).collect())
        .collect()
}

/// Writes a board in the same notation, so failures read like the scenario.
pub fn format_board(grid: &[Vec<Cell>]) -> String {
    grid.iter()
        .map(|row| {
            row.iter()
                .map(|&cell| cell_symbol(cell))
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
            let value: usize = row[1].parse().expect("a whole number");
            match row[0].as_str() {
                "width" => Options {
                    width: value,
                    ..options
                },
                "height" => Options {
                    height: value,
                    ..options
                },
                "rocks" => Options {
                    rocks: value,
                    ..options
                },
                "gems" => Options {
                    gems: value,
                    ..options
                },
                name => panic!("unknown ice slide option \"{name}\""),
            }
        })
}

/// Reads a canonical direction such as "up".
pub fn parse_direction(name: &str) -> Direction {
    match name {
        "up" => Direction::Up,
        "down" => Direction::Down,
        "left" => Direction::Left,
        "right" => Direction::Right,
        _ => panic!("unknown direction \"{name}\""),
    }
}

/// Canonical direction name used in scenarios.
pub fn direction_name(direction: Direction) -> &'static str {
    match direction {
        Direction::Up => "up",
        Direction::Down => "down",
        Direction::Left => "left",
        Direction::Right => "right",
    }
}

/// Canonical event name used in scenarios, e.g. "collect".
pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Slide { .. } => "slide",
        Event::Collect { .. } => "collect",
        Event::Win => "win",
    }
}

/// Canonical status name used in scenarios.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
    }
}
