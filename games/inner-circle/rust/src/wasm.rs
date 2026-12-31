//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Ball, Event, GameState, Options, Status, Vector};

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

fn push_vector(flat: &mut Vec<f64>, each: Vector) {
    flat.push(each.x);
    flat.push(each.y);
}

fn status_place(each: Status) -> f64 {
    match each {
        Status::Ready => 0.0,
        Status::Playing => 1.0,
        Status::Paused => 2.0,
        Status::Lost => 3.0,
    }
}

fn push_ball(flat: &mut Vec<f64>, each: Ball) {
    flat.push(flat_usize(each.id));
    push_vector(flat, each.at);
    push_vector(flat, each.velocity);
    flat.push(flat_usize(each.ticks));
}

fn push_event(flat: &mut Vec<f64>, event: &Event) {
    match event {
        Event::Collect { at, worth } => {
            flat.push(0.0);
            push_vector(flat, *at);
            flat.push(flat_usize(*worth));
        }
        Event::Arrive { ball_id, at } => {
            flat.push(1.0);
            flat.push(flat_usize(*ball_id));
            push_vector(flat, *at);
        }
        Event::Lose { ball_id } => {
            flat.extend([2.0, flat_usize(*ball_id)]);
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

#[wasm_bindgen(js_name = InnerCircleGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = InnerCircleGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, starting_balls: usize, max_balls: usize) -> Game {
        let options = Options {
            starting_balls,
            max_balls,
            ..Options::default()
        };
        let mut rng = SeededRng::new(u64::from(seed));
        let (state, _) = GameState::new(options, &mut rng);
        Game {
            state,
            rng,
            options,
        }
    }

    /// All that a renderer reads, as one flat array: a list after its length, a choice as its place
    /// among its words, and what may be nothing after a 1 or as a 0. In order:
    /// `status`, `player`, `target`, `spot`, `worth`, `balls`, `collected`, `score`.
    #[must_use]
    pub fn snapshot(&self) -> Vec<f64> {
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(status_place(self.state.status));
        push_vector(flat, self.state.player);
        if let Some(each) = self.state.target {
            flat.push(1.0);
            push_vector(flat, each);
        } else {
            flat.push(0.0);
        }
        push_vector(flat, self.state.spot);
        flat.push(flat_usize(self.state.worth()));
        push_each(flat, &self.state.balls, push_ball);
        flat.push(flat_usize(self.state.collected));
        flat.push(flat_usize(self.state.score));
        numbers
    }

    /// Steers the player along `way` until it is steered otherwise, and no longer when its length is 0.
    /// Steering starts a new game, and forgets where the player was sent.
    pub fn steer(&mut self, way_x: f64, way_y: f64) {
        self.state.steer(Vector { x: way_x, y: way_y });
    }

    /// Sends the player to a place. It starts a new game.
    pub fn head_to(&mut self, place_x: f64, place_y: f64) {
        self.state.head_to(Vector {
            x: place_x,
            y: place_y,
        });
    }

    /// Pauses a game that is being played, or resumes a paused one.
    pub fn toggle_pause(&mut self) {
        self.state.toggle_pause();
    }

    /// Advances the game by one tick; in any status but playing it does nothing.
    pub fn tick(&mut self) -> Vec<f64> {
        flat_events(&self.state.tick(&mut self.rng))
    }

    pub fn restart(&mut self) -> Vec<f64> {
        let (state, events) = GameState::new(self.options, &mut self.rng);
        self.state = state;
        flat_events(&events)
    }
}
