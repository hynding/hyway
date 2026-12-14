use hyway_core::data_structures::grids::GridPoint;

/// A tile is its kind: 0 up to `tile_kinds - 1`.
pub type Tile = u8;

/// An edge of the board that new tiles come in from.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    Top,
    Bottom,
    Left,
    Right,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Over,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum OverReason {
    OutOfMoves,
    NoMatches,
}

/// One line of cells that a side fills: the cells of one column (top, bottom) or row (left, right)
/// that belong to that side, from the edge inward.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Lane {
    pub side: Side,
    /// The column or row index.
    pub line: usize,
    pub cells: Vec<GridPoint>,
}

/// A tile sliding to a new cell. New tiles start outside the board, beyond their side's edge.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Drop {
    pub from: GridPoint,
    pub to: GridPoint,
    pub tile: Tile,
    pub is_new: bool,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Event {
    Swap { from: GridPoint, to: GridPoint },
    Reject { from: GridPoint, to: GridPoint },
    Clear { cells: Vec<GridPoint>, chain: u32, points: u32 },
    Drop { drops: Vec<Drop> },
    Over { reason: OverReason },
}
