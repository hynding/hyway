//! Match tile group: swap neighbouring tiles to line up a group of one kind (3 by default, up to 6).
//! Cleared tiles are refilled from one or more sides of the board, and each side's next tiles wait
//! just outside it. Turn-based, pure and UI-agnostic: `swap` changes the state and returns the
//! events to animate.

#[cfg(feature = "wasm")]
pub mod wasm;

mod board;
pub mod constants;
mod deal;
mod game;
mod lanes;
mod matching;
mod options;
mod refill;
mod types;

pub use game::GameState;
pub use hyway_core::data_structures::grids::GridPoint;
pub use hyway_core::math::random::{Rng, SeededRng};
pub use lanes::lane_point;
pub use matching::box_size;
pub use options::{max_blast_radius, Options};
pub use types::{BoxSize, Drop, Event, Explosion, Lane, OverReason, Side, Status, Tile};
