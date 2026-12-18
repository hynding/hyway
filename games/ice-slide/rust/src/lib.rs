//! Ice slide: slide a piece across the ice until a rock or the edge stops it, and collect every gem
//! in as few slides as you can. Levels are generated from a seed and always solvable; the solver
//! gives each level its par. Pure and UI-agnostic: `slide` changes the state and returns the events
//! to animate.

#[cfg(feature = "wasm")]
pub mod wasm;

mod board;
pub mod constants;
mod game;
mod generating;
mod options;
mod solving;
mod types;

pub use game::GameState;
pub use hyway_core::data_structures::grids::GridPoint;
pub use hyway_core::math::geometry::Direction;
pub use hyway_core::math::random::{Rng, SeededRng};
pub use options::Options;
pub use types::{Cell, Event, Level, Status};
