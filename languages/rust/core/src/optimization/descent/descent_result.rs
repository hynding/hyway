/// Where a descent ended.
#[derive(Clone, Debug, PartialEq)]
pub struct DescentResult {
    /// The point it ended at.
    pub point: Vec<f64>,
    /// How many steps it took.
    pub step_count: usize,
    /// Whether the ground was level there, or the descent ran out of steps.
    pub is_settled: bool,
}
