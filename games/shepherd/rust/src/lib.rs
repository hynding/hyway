//! Shepherd: sort each critter that wanders up into the left pen, the right pen, or away as a
//! stray, against a shepherd who learns the herds with a random forest and spots strays with an
//! isolation forest. Turn-based, pure and UI-agnostic: `sort` changes the state and returns the
//! events to animate.

#[cfg(feature = "wasm")]
pub mod wasm;

pub mod constants;
mod critters;
mod game;
mod options;
mod shepherd;
mod types;

pub use critters::distance;
pub use game::GameState;
pub use hyway_core::math::random::{Rng, SeededRng};
pub use options::Options;
pub use shepherd::shepherd_guess;
pub use types::{Critter, Event, Kind, Pen, ShepherdGuess, Status};
