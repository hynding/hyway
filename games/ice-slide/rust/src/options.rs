use crate::constants::{MAX_BOARD_LENGTH, MAX_GEMS, MIN_BOARD_LENGTH, MIN_GEMS};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Options {
    /// Columns, 4 to 16.
    pub width: usize,
    /// Rows, 4 to 16.
    pub height: usize,
    /// Rocks on the board, at most half of its cells.
    pub rocks: usize,
    /// Gems to collect, 1 to 12.
    pub gems: usize,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            width: 8,
            height: 8,
            rocks: 10,
            gems: 5,
        }
    }
}

fn is_between(value: usize, min: usize, max: usize) -> bool {
    (min..=max).contains(&value)
}

impl Options {
    /// Rejects options the game can't run with, in the same order as the TypeScript checks.
    ///
    /// # Panics
    /// With the same messages as the TypeScript `RangeError`s, e.g. "width must be between 4 and 16".
    pub fn validate(&self) {
        assert!(
            is_between(self.width, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH),
            "width must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            is_between(self.height, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH),
            "height must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            is_between(self.gems, MIN_GEMS, MAX_GEMS),
            "gems must be between {MIN_GEMS} and {MAX_GEMS}"
        );
        assert!(
            self.rocks <= self.width * self.height / 2,
            "rocks must be at most half of the board"
        );
    }
}
