use crate::constants::{
    MAX_BOARD_LENGTH, MAX_MATCH_SIZE, MAX_TILE_KINDS, MIN_BOARD_LENGTH, MIN_MATCH_SIZE,
    MIN_TILE_KINDS,
};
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
    /// Also clear a filled box of one kind; its size comes from the match size (see `box_size`).
    pub box_matches: bool,
    /// A box match also clears every tile within `blast_radius` of it. Needs `box_matches`.
    pub exploding_boxes: bool,
    /// Steps (diagonals count as one) from a box that an explosion reaches: 1 to half the longest side.
    pub blast_radius: usize,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            width: 8,
            height: 8,
            match_size: MIN_MATCH_SIZE,
            tile_kinds: 6,
            sides: vec![Side::Top],
            move_limit: Some(30),
            box_matches: false,
            exploding_boxes: false,
            blast_radius: 1,
        }
    }
}

/// The largest blast radius: half the board's longest side.
#[must_use]
pub fn max_blast_radius(width: usize, height: usize) -> usize {
    width.max(height) / 2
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
        self.validate_board();
        self.validate_rules();
    }

    /// Checks the board's size, tiles and sides, in the same order as the TypeScript checks.
    fn validate_board(&self) {
        assert!(
            is_between(self.width, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH),
            "width must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            is_between(self.height, MIN_BOARD_LENGTH, MAX_BOARD_LENGTH),
            "height must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            is_between(self.match_size, MIN_MATCH_SIZE, MAX_MATCH_SIZE),
            "match size must be between {MIN_MATCH_SIZE} and {MAX_MATCH_SIZE}"
        );
        assert!(
            self.match_size <= self.width.max(self.height),
            "match size must fit on the board"
        );
        assert!(
            is_between(self.tile_kinds, MIN_TILE_KINDS, MAX_TILE_KINDS),
            "tile kinds must be between {MIN_TILE_KINDS} and {MAX_TILE_KINDS}"
        );
        assert!(!self.sides.is_empty(), "sides must name at least one side");
        let repeats = self
            .sides
            .iter()
            .enumerate()
            .any(|(i, side)| self.sides[..i].contains(side));
        assert!(!repeats, "sides must not repeat");
    }

    /// Checks the move limit and the box rules.
    fn validate_rules(&self) {
        assert!(self.move_limit != Some(0), "move limit must be at least 1");
        assert!(
            !self.exploding_boxes || self.box_matches,
            "exploding boxes need box matches"
        );
        assert!(
            is_between(
                self.blast_radius,
                1,
                max_blast_radius(self.width, self.height)
            ),
            "blast radius must be between 1 and half the longest side"
        );
    }
}
