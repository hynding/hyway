//! Limits and tuning shared by the game's modules.

use hyway_core::math::geometry::Direction;

/// The narrowest and shortest board.
pub const MIN_BOARD_LENGTH: usize = 4;
/// The widest and tallest board.
pub const MAX_BOARD_LENGTH: usize = 16;
/// The fewest gems a generated level has.
pub const MIN_GEMS: usize = 1;
/// The solver tracks collected gems as bits, so its work doubles with each gem.
pub const MAX_GEMS: usize = 12;

/// Random slides per gem when generating a level; gems go only where these slides passed.
pub const SLIDES_PER_GEM: usize = 3;
/// Levels tried before giving up on options that leave too little room to slide.
pub const GENERATION_ATTEMPTS: usize = 100;

/// The order the solver tries slides in, which breaks ties between equally short solutions.
pub const DIRECTIONS: [Direction; 4] = [
    Direction::Up,
    Direction::Down,
    Direction::Left,
    Direction::Right,
];
