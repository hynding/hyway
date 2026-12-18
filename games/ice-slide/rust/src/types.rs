use hyway_core::data_structures::grids::GridPoint;

/// A level as it starts: where the rocks and gems are and where the piece begins.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Level {
    pub width: usize,
    pub height: usize,
    pub rocks: Vec<GridPoint>,
    pub gems: Vec<GridPoint>,
    pub start: GridPoint,
}

/// What one cell of the board shows, as `to_grid` gives it and `from_grid` takes it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Cell {
    Ice,
    Rock,
    Gem,
    Piece,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Won,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Slide {
        from: GridPoint,
        to: GridPoint,
    },
    /// One per gem, in the order the piece reaches them.
    Collect {
        at: GridPoint,
    },
    Win,
}
