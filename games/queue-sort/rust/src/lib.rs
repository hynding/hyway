//! Queue sort: pour the top run of one queue onto another until every queue holds one kind. A run
//! pours whole, onto an empty queue or matching items. Turn-based, pure and UI-agnostic: each move
//! changes the state and returns the events to animate, and a solver finds pours that finish the game.

#[cfg(feature = "wasm")]
pub mod wasm;

pub mod constants;
mod deal;
mod game;
mod options;
mod queues;
mod solver;
mod types;

pub use game::GameState;
pub use hyway_core::math::random::{Rng, SeededRng};
pub use options::Options;
pub use types::{Event, Item, Pour, Poured, Status};
