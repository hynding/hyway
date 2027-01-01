use crate::data_structures::grids::{GridPoint, GridSize};

/// From where to where on a grid.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct GridRoute {
    /// The size of the grid.
    pub size: GridSize,
    /// The point to go from.
    pub start: GridPoint,
    /// The point to go to.
    pub goal: GridPoint,
}
