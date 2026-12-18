//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API: numbers, typed
//! arrays and strings instead of nested structs. Events leave as JSON in the same shape as the
//! TypeScript `GameEvent`s.
#![expect(
    clippy::cast_precision_loss,
    reason = "pen codes and counts are tiny whole numbers"
)]

use wasm_bindgen::prelude::*;

use crate::{Event, GameState, Kind, Options, Pen, SeededRng, Status};

fn kind_name(kind: Kind) -> &'static str {
    match kind {
        Kind::Left => "left",
        Kind::Right => "right",
        Kind::Stray => "stray",
    }
}

fn parse_kind(name: &str) -> Kind {
    match name {
        "left" => Kind::Left,
        "right" => Kind::Right,
        "stray" => Kind::Stray,
        other => panic!("unknown kind {other:?}"),
    }
}

fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
        Status::Lost => "lost",
        Status::Tied => "tied",
    }
}

/// An event as JSON in the TypeScript `GameEvent` shape.
fn event_json(event: &Event) -> String {
    match event {
        Event::Sorted {
            choice,
            shepherd_choice,
            kind,
            anomaly_score,
        } => format!(
            r#"{{"type":"sorted","choice":"{}","shepherdChoice":"{}","kind":"{}","anomalyScore":{anomaly_score}}}"#,
            kind_name(*choice),
            kind_name(*shepherd_choice),
            kind_name(*kind),
        ),
        Event::Penned { pen } => {
            format!(
                r#"{{"type":"penned","pen":"{}"}}"#,
                kind_name((*pen).into())
            )
        }
        Event::Over { status } => {
            format!(r#"{{"type":"over","status":"{}"}}"#, status_name(*status))
        }
    }
}

/// A game of Shepherd with its own seeded random, on the default options.
#[wasm_bindgen]
pub struct ShepherdGame {
    state: GameState,
    rng: SeededRng,
}

#[wasm_bindgen]
impl ShepherdGame {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32) -> ShepherdGame {
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(Options::default(), &mut rng);
        ShepherdGame { state, rng }
    }

    /// Flat `[pen, size, hue, spots, ...]` for every penned critter; pen is 0 for left, 1 for right.
    #[must_use]
    pub fn pens(&self) -> Vec<f64> {
        self.state
            .pens
            .iter()
            .flat_map(|critter| {
                let pen = if critter.kind.pen() == Some(Pen::Right) {
                    1.0
                } else {
                    0.0
                };
                std::iter::once(pen).chain(critter.features.iter().copied())
            })
            .collect()
    }

    /// The waiting critter's `[size, hue, spots]`.
    #[must_use]
    pub fn critter(&self) -> Vec<f64> {
        self.state.critter.features.clone()
    }

    #[must_use]
    pub fn round(&self) -> f64 {
        self.state.round as f64
    }

    #[must_use]
    pub fn rounds(&self) -> f64 {
        self.state.options.rounds as f64
    }

    #[must_use]
    pub fn player_score(&self) -> f64 {
        self.state.player_score as f64
    }

    #[must_use]
    pub fn shepherd_score(&self) -> f64 {
        self.state.shepherd_score as f64
    }

    #[must_use]
    pub fn status(&self) -> String {
        status_name(self.state.status).into()
    }

    /// Sorts the waiting critter as `choice` ("left", "right" or "stray"); returns the events as a JSON array.
    pub fn sort(&mut self, choice: &str) -> String {
        let events = self.state.sort(parse_kind(choice), &mut self.rng);
        let items: Vec<String> = events.iter().map(event_json).collect();
        format!("[{}]", items.join(","))
    }

    /// A new game with the same seeded random carrying on.
    pub fn restart(&mut self) {
        self.state = GameState::new(Options::default(), &mut self.rng);
    }
}
