//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::too_many_arguments,
    clippy::fn_params_excessive_bools,
    reason = "wasm-bindgen exports take flat values, not an options struct"
)]

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{
    Drop, Event, Explosion, GameState, GridPoint, Options, OverReason, Side, Status, TilePair,
    WaitingTile,
};

fn flat_usize(each: usize) -> f64 {
    f64::from(u32::try_from(each).expect("the number fits in a u32"))
}

/// How many items there are, then each.
fn push_each<T: Copy>(flat: &mut Vec<f64>, items: &[T], push: fn(&mut Vec<f64>, T)) {
    flat.push(flat_usize(items.len()));
    for each in items {
        push(flat, *each);
    }
}

fn parse_side(name: &str) -> Option<Side> {
    match name {
        "top" => Some(Side::Top),
        "bottom" => Some(Side::Bottom),
        "left" => Some(Side::Left),
        "right" => Some(Side::Right),
        _ => None,
    }
}

fn push_grid_point(flat: &mut Vec<f64>, each: GridPoint) {
    flat.push(f64::from(each.x));
    flat.push(f64::from(each.y));
}

fn push_tile_pair(flat: &mut Vec<f64>, each: TilePair) {
    push_grid_point(flat, each.one);
    push_grid_point(flat, each.other);
}

fn push_explosion(flat: &mut Vec<f64>, each: Explosion) {
    push_grid_point(flat, each.cell);
    flat.push(flat_usize(each.ring));
}

fn push_drop(flat: &mut Vec<f64>, each: Drop) {
    push_grid_point(flat, each.from);
    push_grid_point(flat, each.to);
    flat.push(flat_usize(each.tile));
    flat.push(f64::from(u8::from(each.is_new)));
}

fn over_reason_place(each: OverReason) -> f64 {
    match each {
        OverReason::MovesSpent => 0.0,
        OverReason::Stuck => 1.0,
    }
}

fn side_place(each: Side) -> f64 {
    match each {
        Side::Top => 0.0,
        Side::Bottom => 1.0,
        Side::Left => 2.0,
        Side::Right => 3.0,
    }
}

fn push_waiting_tile(flat: &mut Vec<f64>, each: WaitingTile) {
    flat.push(side_place(each.side));
    push_grid_point(flat, each.cell);
    flat.push(flat_usize(each.tile));
}

fn push_event(flat: &mut Vec<f64>, event: &Event) {
    match event {
        Event::Swap { pair } => {
            flat.push(0.0);
            push_tile_pair(flat, *pair);
        }
        Event::Reject { pair } => {
            flat.push(1.0);
            push_tile_pair(flat, *pair);
        }
        Event::Clear {
            cells,
            exploded,
            chain,
            points,
        } => {
            flat.push(2.0);
            push_each(flat, cells, push_grid_point);
            push_each(flat, exploded, push_explosion);
            flat.push(flat_usize(*chain));
            flat.push(flat_usize(*points));
        }
        Event::Drop { drops, incoming } => {
            flat.push(3.0);
            push_each(flat, drops, push_drop);
            flat.push(flat_usize(incoming.len()));
            for each in incoming {
                flat.push(flat_usize(*each));
            }
        }
        Event::Over { reason } => {
            flat.extend([4.0, over_reason_place(*reason)]);
        }
    }
}

/// Each event as its place among the game's events, then what it carries.
fn flat_events(events: &[Event]) -> Vec<f64> {
    let mut flat = Vec::new();
    for event in events {
        push_event(&mut flat, event);
    }
    flat
}

#[wasm_bindgen(js_name = MatchTileGroupGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = MatchTileGroupGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(
        seed: u32,
        width: usize,
        height: usize,
        match_size: usize,
        tile_kinds: usize,
        sides: Vec<String>,
        move_limit: Option<usize>,
        box_matches: bool,
        exploding_boxes: bool,
        blast_radius: usize,
    ) -> Game {
        let sides = sides
            .into_iter()
            .filter_map(|word| parse_side(&word))
            .collect();
        let options = Options {
            width,
            height,
            match_size,
            tile_kinds,
            sides,
            move_limit,
            box_matches,
            exploding_boxes,
            blast_radius,
        };
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(&options, &mut rng);
        Game {
            state,
            rng,
            options,
        }
    }

    /// Columns, 3 to 16.
    #[must_use]
    pub fn width(&self) -> usize {
        self.options.width
    }

    /// Rows, 3 to 16.
    #[must_use]
    pub fn height(&self) -> usize {
        self.options.height
    }

    /// Kinds of tile, 3 to 8.
    #[must_use]
    pub fn tile_kinds(&self) -> usize {
        self.options.tile_kinds
    }

    /// As one flat array, each list after its length. The kind of each tile, from 0 up, in rows from the top; full between moves.
    #[must_use]
    pub fn tiles(&self) -> Vec<f64> {
        let shown = &self.state.tiles;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(flat_usize(shown.len()));
        for each in shown {
            flat.push(flat_usize(each.len()));
            for each in each {
                flat.push(flat_usize(*each));
            }
        }
        numbers
    }

    /// As one flat array, each list after its length. The side whose new tiles reach each cell, in rows from the top.
    #[must_use]
    pub fn cell_sides(&self) -> Vec<f64> {
        let shown = &self.state.cell_sides();
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(flat_usize(shown.len()));
        for each in shown {
            flat.push(flat_usize(each.len()));
            for each in each {
                flat.push(side_place(*each));
            }
        }
        numbers
    }

    /// As one flat array, each list after its length. The next tile of each lane, in the order of `lanes`.
    #[must_use]
    pub fn incoming(&self) -> Vec<f64> {
        let shown = &self.state.waiting_tiles();
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        push_each(flat, shown, push_waiting_tile);
        numbers
    }

    #[must_use]
    pub fn score(&self) -> usize {
        self.state.score
    }

    /// `undefined` when there is none. What is left of the move limit, if any.
    #[must_use]
    pub fn moves_left(&self) -> Option<usize> {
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

    /// `"movesSpent"` or `"stuck"`, or `undefined` when there is none.
    #[must_use]
    pub fn over_reason(&self) -> Option<String> {
        self.state.over_reason.map(|each| {
            match each {
                OverReason::MovesSpent => "movesSpent",
                OverReason::Stuck => "stuck",
            }
            .to_string()
        })
    }

    /// Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides
    /// and clears any chains that follow, then counts as a move. Any other swap (or one after the
    /// game is over) is rejected and changes nothing.
    pub fn swap(
        &mut self,
        pair_one_x: i32,
        pair_one_y: i32,
        pair_other_x: i32,
        pair_other_y: i32,
    ) -> Vec<f64> {
        flat_events(&self.state.swap(
            TilePair {
                one: GridPoint {
                    x: pair_one_x,
                    y: pair_one_y,
                },
                other: GridPoint {
                    x: pair_other_x,
                    y: pair_other_y,
                },
            },
            &mut self.rng,
        ))
    }

    pub fn restart(&mut self) {
        self.state = GameState::new(&self.options, &mut self.rng);
    }
}
