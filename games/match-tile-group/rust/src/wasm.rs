//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API: typed arrays and
//! strings instead of nested structs. Options arrive as a query string and events leave as JSON in
//! the same shape as the TypeScript `GameEvent`s.
#![expect(
    clippy::too_many_arguments,
    reason = "wasm-bindgen exports take flat numbers, not structs"
)]
#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    reason = "board sides are at most MAX_BOARD_LENGTH"
)]

use wasm_bindgen::prelude::*;

use crate::{
    Drop, Event, Explosion, GameState, GridPoint, Options, OverReason, SeededRng, Side, Status,
};

fn side_name(side: Side) -> &'static str {
    match side {
        Side::Top => "top",
        Side::Bottom => "bottom",
        Side::Left => "left",
        Side::Right => "right",
    }
}

fn parse_side(name: &str) -> Side {
    match name {
        "top" => Side::Top,
        "bottom" => Side::Bottom,
        "left" => Side::Left,
        "right" => Side::Right,
        other => panic!("unknown side {other:?}"),
    }
}

fn parse_number(name: &str, value: &str) -> usize {
    value
        .parse()
        .unwrap_or_else(|_| panic!("{name} needs a number"))
}

/// Reads `width=8&height=8&matchSize=3&tileKinds=6&sides=top,left&moveLimit=30&boxMatches=1&explodingBoxes=1&blastRadius=2` (`moveLimit=none`
/// for no limit). Missing keys keep their defaults.
fn parse_options(query: &str) -> Options {
    query
        .split('&')
        .filter(|pair| !pair.is_empty())
        .fold(Options::default(), |options, pair| {
            let (name, value) = pair.split_once('=').unwrap_or((pair, ""));
            with_option(options, name, value)
        })
}

/// `options` with the query key `name` set to `value`; unknown keys change nothing.
fn with_option(options: Options, name: &str, value: &str) -> Options {
    match name {
        "width" => Options {
            width: parse_number(name, value),
            ..options
        },
        "height" => Options {
            height: parse_number(name, value),
            ..options
        },
        "matchSize" => Options {
            match_size: parse_number(name, value),
            ..options
        },
        "tileKinds" => Options {
            tile_kinds: parse_number(name, value),
            ..options
        },
        "sides" => Options {
            sides: value.split(',').map(parse_side).collect(),
            ..options
        },
        _ => with_rule_option(options, name, value),
    }
}

/// `with_option` for the keys that change the rules rather than the board.
fn with_rule_option(options: Options, name: &str, value: &str) -> Options {
    match name {
        "moveLimit" => Options {
            move_limit: (value != "none").then(|| parse_number(name, value) as u32),
            ..options
        },
        "boxMatches" => Options {
            box_matches: value == "1",
            ..options
        },
        "explodingBoxes" => Options {
            exploding_boxes: value == "1",
            ..options
        },
        "blastRadius" => Options {
            blast_radius: parse_number(name, value),
            ..options
        },
        _ => options,
    }
}

fn point_json(point: GridPoint) -> String {
    format!(r#"{{"x":{},"y":{}}}"#, point.x, point.y)
}

fn drop_json(drop: &Drop) -> String {
    format!(
        r#"{{"from":{},"to":{},"tile":{},"isNew":{}}}"#,
        point_json(drop.from),
        point_json(drop.to),
        drop.tile,
        drop.is_new
    )
}

fn explosion_json(explosion: &Explosion) -> String {
    format!(
        r#"{{"cell":{},"ring":{}}}"#,
        point_json(explosion.cell),
        explosion.ring
    )
}

fn over_reason_name(reason: OverReason) -> &'static str {
    match reason {
        OverReason::OutOfMoves => "outOfMoves",
        OverReason::NoMatches => "noMatches",
    }
}

fn join(items: impl Iterator<Item = String>) -> String {
    items.collect::<Vec<_>>().join(",")
}

fn event_json(event: &Event) -> String {
    match event {
        Event::Swap { from, to } => format!(
            r#"{{"type":"swap","from":{},"to":{}}}"#,
            point_json(*from),
            point_json(*to)
        ),
        Event::Reject { from, to } => format!(
            r#"{{"type":"reject","from":{},"to":{}}}"#,
            point_json(*from),
            point_json(*to)
        ),
        Event::Clear {
            cells,
            exploded,
            chain,
            points,
        } => format!(
            r#"{{"type":"clear","cells":[{}],"exploded":[{}],"chain":{chain},"points":{points}}}"#,
            join(cells.iter().map(|c| point_json(*c))),
            join(exploded.iter().map(explosion_json))
        ),
        Event::Drop { drops, incoming } => format!(
            r#"{{"type":"drop","drops":[{}],"incoming":[{}]}}"#,
            join(drops.iter().map(drop_json)),
            join(incoming.iter().map(ToString::to_string))
        ),
        Event::Over { reason } => format!(
            r#"{{"type":"over","reason":"{}"}}"#,
            over_reason_name(*reason)
        ),
    }
}

#[wasm_bindgen(js_name = MatchTileGroupGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
}

#[wasm_bindgen(js_class = MatchTileGroupGame)]
impl Game {
    /// `options` is a query string; see `parse_options`. Panics on invalid options.
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, options: &str) -> Game {
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(parse_options(options), &mut rng);
        Game { state, rng }
    }

    #[must_use]
    pub fn width(&self) -> usize {
        self.state.width
    }

    #[must_use]
    pub fn height(&self) -> usize {
        self.state.height
    }

    #[must_use]
    pub fn tile_kinds(&self) -> usize {
        self.state.options.tile_kinds
    }

    /// Row-major tile kinds.
    #[must_use]
    pub fn tiles(&self) -> Vec<u8> {
        self.state.tiles.clone()
    }

    /// Each lane's next tile, in lane order.
    #[must_use]
    pub fn incoming(&self) -> Vec<u8> {
        self.state.incoming.clone()
    }

    /// Comma-separated side of each lane, in lane order.
    #[must_use]
    pub fn lane_sides(&self) -> String {
        self.state
            .lanes()
            .iter()
            .map(|lane| side_name(lane.side))
            .collect::<Vec<_>>()
            .join(",")
    }

    /// Each lane's column or row, in lane order.
    #[must_use]
    pub fn lane_lines(&self) -> Vec<u32> {
        self.state
            .lanes()
            .iter()
            .map(|lane| lane.line as u32)
            .collect()
    }

    /// Comma-separated side of each cell, row-major.
    #[must_use]
    pub fn cell_sides(&self) -> String {
        let (width, height) = (self.state.width as i32, self.state.height as i32);
        let points = (0..height).flat_map(|y| (0..width).map(move |x| GridPoint { x, y }));
        points
            .map(|point| side_name(self.state.cell_side(point)))
            .collect::<Vec<_>>()
            .join(",")
    }

    #[must_use]
    pub fn score(&self) -> u32 {
        self.state.score
    }

    /// `undefined` when there is no move limit.
    #[must_use]
    pub fn moves_left(&self) -> Option<u32> {
        self.state.moves_left
    }

    /// `"playing"` or `"over"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Playing => "playing",
            Status::Over => "over",
        }
        .to_string()
    }

    /// `"outOfMoves"`, `"noMatches"`, or empty while playing.
    pub fn over_reason(&self) -> String {
        self.state
            .over_reason
            .map_or("", over_reason_name)
            .to_string()
    }

    /// Swaps two cells; returns the events as a JSON array.
    pub fn swap(&mut self, from_x: i32, from_y: i32, to_x: i32, to_y: i32) -> String {
        let events = self.state.swap(
            GridPoint {
                x: from_x,
                y: from_y,
            },
            GridPoint { x: to_x, y: to_y },
            &mut self.rng,
        );
        format!("[{}]", join(events.iter().map(event_json)))
    }

    /// Starts over with new options (a query string, as for the constructor).
    pub fn restart(&mut self, options: &str) {
        self.state = GameState::new(parse_options(options), &mut self.rng);
    }
}
