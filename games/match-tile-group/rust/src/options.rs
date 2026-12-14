use crate::constants::{MAX_BOARD_LENGTH, MAX_MATCH_SIZE, MAX_TILE_KINDS, MIN_BOARD_LENGTH, MIN_MATCH_SIZE, MIN_TILE_KINDS};
use crate::Side;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Options {
    /// Columns, 3 to 16.
    pub width: usize,
    /// Rows, 3 to 16.
    pub height: usize,
    /// Tiles of one kind in a line that clear, 3 to 6.
    pub match_size: usize,
    /// Kinds of tile, 3 to 8.
    pub tile_kinds: usize,
    /// Edges new tiles come in from, at least one, each once.
    pub sides: Vec<Side>,
    /// Moves before the game is over; `None` for no limit.
    pub move_limit: Option<u32>,
}

impl Default for Options {
    fn default() -> Self {
        Self { width: 8, height: 8, match_size: MIN_MATCH_SIZE, tile_kinds: 6, sides: vec![Side::Top], move_limit: Some(30) }
    }
}

fn is_between(value: usize, min: usize, max: usize) -> bool {
    (min..=max).contains(&value)
}

impl Options {
    /// Rejects options the game can't run with.
    ///
    /// # Panics
    /// With the same messages as the TypeScript `RangeError`s, e.g. "width must be between 3 and 16".
    pub fn validate(&self) {
        assert!(is_between(self.width, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH), "width must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}");
        assert!(is_between(self.height, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH), "height must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}");
        assert!(is_between(self.match_size, MIN_MATCH_SIZE, MAX_MATCH_SIZE), "match size must be between {MIN_MATCH_SIZE} and {MAX_MATCH_SIZE}");
        assert!(self.match_size <= self.width.max(self.height), "match size must fit on the board");
        assert!(is_between(self.tile_kinds, MIN_TILE_KINDS, MAX_TILE_KINDS), "tile kinds must be between {MIN_TILE_KINDS} and {MAX_TILE_KINDS}");
        assert!(!self.sides.is_empty(), "sides must name at least one side");
        let repeats = self.sides.iter().enumerate().any(|(i, side)| self.sides[..i].contains(side));
        assert!(!repeats, "sides must not repeat");
        assert!(self.move_limit != Some(0), "move limit must be at least 1");
    }
}
