use cucumber::gherkin::Step;
use game_match_tile_group::{Event, GridPoint, Options, OverReason, Side, Tile};

const FIRST_TILE_LETTER: u8 = b'A';

fn table(step: &Step) -> &Vec<Vec<String>> {
    &step.table.as_ref().expect("step needs a table").rows
}

/// Tiles are letters in scenarios: "A" is kind 0.
pub fn parse_tile(letter: char) -> Tile {
    letter as u8 - FIRST_TILE_LETTER
}

pub fn format_tile(tile: Tile) -> char {
    (FIRST_TILE_LETTER + tile) as char
}

pub fn parse_grid(step: &Step) -> Vec<Vec<Tile>> {
    table(step).iter().map(|row| row.iter().map(|cell| parse_tile(cell.chars().next().expect("empty cell"))).collect()).collect()
}

pub fn format_grid(grid: &[Vec<Tile>]) -> Vec<Vec<String>> {
    grid.iter().map(|row| row.iter().map(|&tile| format_tile(tile).to_string()).collect()).collect()
}

pub fn table_rows(step: &Step) -> Vec<Vec<String>> {
    table(step).clone()
}

pub fn parse_side(name: &str) -> Side {
    match name {
        "top" => Side::Top,
        "bottom" => Side::Bottom,
        "left" => Side::Left,
        "right" => Side::Right,
        other => panic!("unknown side {other:?}"),
    }
}

/// Reads "x,y".
pub fn parse_point(text: &str) -> GridPoint {
    let (x, y) = text.split_once(',').expect("a point is written x,y");
    GridPoint { x: x.parse().expect("x"), y: y.parse().expect("y") }
}

/// Reads "on" or "off".
fn parse_switch(value: &str) -> bool {
    match value {
        "on" => true,
        "off" => false,
        other => panic!("expected on or off, got {other:?}"),
    }
}

/// Writes points as "x,y x,y".
pub fn format_points(points: &[GridPoint]) -> String {
    points.iter().map(|p| format!("{},{}", p.x, p.y)).collect::<Vec<_>>().join(" ")
}

fn apply_option(options: Options, name: &str, value: &str) -> Options {
    let number = || value.parse::<usize>().unwrap_or_else(|_| panic!("{name} needs a number"));
    match name {
        "width" => Options { width: number(), ..options },
        "height" => Options { height: number(), ..options },
        "match size" => Options { match_size: number(), ..options },
        "tile kinds" => Options { tile_kinds: number(), ..options },
        "sides" => Options { sides: value.split(',').map(parse_side).collect(), ..options },
        "move limit" => Options { move_limit: (value != "none").then(|| number() as u32), ..options },
        "box matches" => Options { box_matches: parse_switch(value), ..options },
        "exploding boxes" => Options { exploding_boxes: parse_switch(value), ..options },
        "blast radius" => Options { blast_radius: number(), ..options },
        other => panic!("unknown match tile group option {other:?}"),
    }
}

/// Reads a two-column table of canonical option names and values.
pub fn parse_options(step: &Step) -> Options {
    table(step).iter().fold(Options::default(), |options, row| apply_option(options, &row[0], &row[1]))
}

/// Values that make the game draw the given tiles in turn, for `tile_kinds` kinds: each lands in
/// the middle of its kind's share of [0, 1).
pub fn scripted_values(letters: &str, tile_kinds: usize) -> Vec<f64> {
    letters.chars().map(|letter| (parse_tile(letter) as f64 + 0.5) / tile_kinds as f64).collect()
}

pub fn over_reason_name(reason: Option<OverReason>) -> &'static str {
    match reason {
        None => "none",
        Some(OverReason::OutOfMoves) => "out of moves",
        Some(OverReason::NoMatches) => "no matches",
    }
}

pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Swap { .. } => "swap",
        Event::Reject { .. } => "reject",
        Event::Clear { .. } => "clear",
        Event::Drop { .. } => "drop",
        Event::Over { .. } => "over",
    }
}

pub fn moves_left_name(moves_left: Option<u32>) -> String {
    moves_left.map_or_else(|| "unlimited".to_string(), |left| left.to_string())
}
