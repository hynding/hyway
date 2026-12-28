use super::GridSize;

/// What a random varied grid is made of.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct VariedGridPlan {
    /// How big the grid is.
    pub size: GridSize,
    /// The numbers to fill it with: 0 up to this one, which is not among them.
    pub kinds: usize,
    /// The boxes that may not hold one number in every cell.
    pub boxes: Vec<GridSize>,
}
