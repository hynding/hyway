use super::GridPoint;

/// Where a random walk starts and how many steps it takes.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct WalkPlan {
    /// The point the walk starts from.
    pub start: GridPoint,
    /// Steps to take, each along one path.
    pub step_count: usize,
}
