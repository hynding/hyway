//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Critter, Event, GameState, Kind, Options, Status};

fn parse_kind(name: &str) -> Option<Kind> {
    match name {
        "left" => Some(Kind::Left),
        "right" => Some(Kind::Right),
        "stray" => Some(Kind::Stray),
        _ => None,
    }
}

fn kind_place(each: Kind) -> f64 {
    match each {
        Kind::Left => 0.0,
        Kind::Right => 1.0,
        Kind::Stray => 2.0,
    }
}

fn status_place(each: Status) -> f64 {
    match each {
        Status::Playing => 0.0,
        Status::Won => 1.0,
        Status::Lost => 2.0,
        Status::Tied => 3.0,
    }
}

fn push_critter(flat: &mut Vec<f64>, each: &Critter) {
    flat.push(f64::from(
        u32::try_from(each.look.len()).expect("the number fits in a u32"),
    ));
    for each in &each.look {
        flat.push(*each);
    }
    flat.push(kind_place(each.kind));
}

fn push_event(flat: &mut Vec<f64>, event: &Event) {
    match event {
        Event::Sorted {
            choice,
            shepherd_choice,
            kind,
            anomaly_score,
        } => {
            flat.push(0.0);
            flat.push(kind_place(*choice));
            flat.push(kind_place(*shepherd_choice));
            flat.push(kind_place(*kind));
            flat.push(*anomaly_score);
        }
        Event::Penned { pen } => {
            flat.push(1.0);
            flat.push(kind_place(*pen));
        }
        Event::Over { status } => {
            flat.push(2.0);
            flat.push(status_place(*status));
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

#[wasm_bindgen(js_name = ShepherdGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = ShepherdGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32) -> Game {
        let options = Options::default();
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(options, &mut rng);
        Game {
            state,
            rng,
            options,
        }
    }

    /// As one flat array, each list after its length. Every critter known to be in a pen, in the order they arrived.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn pens(&self) -> Vec<f64> {
        let shown = &self.state.pens;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(f64::from(
            u32::try_from(shown.len()).expect("the number fits in a u32"),
        ));
        for each in shown {
            push_critter(flat, each);
        }
        numbers
    }

    /// As one flat array, each list after its length. The critter waiting to be sorted.
    #[must_use]
    pub fn critter(&self) -> Vec<f64> {
        let shown = &self.state.critter;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        push_critter(flat, shown);
        numbers
    }

    /// The round being played, from 1 up to the rounds option.
    #[must_use]
    pub fn round(&self) -> usize {
        self.state.round
    }

    /// Critters to sort before the game ends, 1 to 50.
    #[must_use]
    pub fn rounds(&self) -> usize {
        self.options.rounds
    }

    #[must_use]
    pub fn player_score(&self) -> usize {
        self.state.player_score
    }

    #[must_use]
    pub fn shepherd_score(&self) -> usize {
        self.state.shepherd_score
    }

    /// `"playing"`, `"won"`, `"lost"` or `"tied"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Playing => "playing",
            Status::Won => "won",
            Status::Lost => "lost",
            Status::Tied => "tied",
        }
        .to_string()
    }

    /// Sorts the waiting critter as `choice`, asks the shepherd for its guess, scores both, then
    /// brings the next critter or ends the game. Does nothing once the game is over.
    pub fn sort(&mut self, choice: &str) -> Vec<f64> {
        parse_kind(choice).map_or_else(Vec::new, |read| {
            flat_events(&self.state.sort(read, &mut self.rng))
        })
    }

    pub fn restart(&mut self) {
        self.state = GameState::new(self.options, &mut self.rng);
    }
}
