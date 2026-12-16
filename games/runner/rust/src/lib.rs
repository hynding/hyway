//! Infinite runner in a wide 2.4:1 view. Jump hurdles, slide under beams, shoot drones and kick the
//! brutes chasing from behind, as speed and waves of obstacles build up to configurable caps.
//! Tick-based, pure and UI-agnostic: the host calls `tick` 60 times a second, sends actions with
//! `act`, and renders the resulting state.

#[cfg(feature = "wasm")]
pub mod wasm;

pub mod constants;
mod game;
mod obstacles;
mod options;
mod player;
mod progression;
mod types;
mod waves;

pub use game::GameState;
pub use hyway_core::math::random::{Rng, SeededRng};
pub use obstacles::{obstacle_spec, ObstacleSpec};
pub use options::Options;
pub use player::Player;
pub use types::{
    Action, Approach, Attack, BufferedAction, Event, Movement, Obstacle, ObstacleKind, Projectile,
    Status,
};
pub use waves::{WaveEntry, WAVE_PATTERNS};
