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

fn status_place(each: Status) -> f64 {
    match each {
        Status::Playing => 0.0,
        Status::Over => 1.0,
    }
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

    /// All that a renderer reads, as one flat array: a list after its length, a choice as its place
    /// among its words, and what may be nothing after a 1 or as a 0. In order:
    /// `width`, `height`, `tile kinds`, `tiles`, `cell sides`, `incoming`, `score`, `moves left`, `status`, `over reason`.
    #[must_use]
    pub fn snapshot(&self) -> Vec<f64> {
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(flat_usize(self.options.width));
        flat.push(flat_usize(self.options.height));
        flat.push(flat_usize(self.options.tile_kinds));
        flat.push(flat_usize(self.state.tiles.len()));
        for each in &self.state.tiles {
            flat.push(flat_usize(each.len()));
            for each in each {
                flat.push(flat_usize(*each));
            }
        }
        flat.push(flat_usize(self.state.cell_sides().len()));
        for each in &self.state.cell_sides() {
            flat.push(flat_usize(each.len()));
            for each in each {
                flat.push(side_place(*each));
            }
        }
        push_each(flat, &self.state.waiting_tiles(), push_waiting_tile);
        flat.push(flat_usize(self.state.score));
        if let Some(each) = self.state.moves_left {
            flat.push(1.0);
            flat.push(flat_usize(each));
        } else {
            flat.push(0.0);
        }
        flat.push(status_place(self.state.status));
        if let Some(each) = self.state.over_reason {
            flat.push(1.0);
            flat.push(over_reason_place(each));
        } else {
            flat.push(0.0);
        }
        numbers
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
