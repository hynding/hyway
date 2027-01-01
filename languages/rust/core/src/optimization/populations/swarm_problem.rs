/// Something to make as cheap as possible within bounds, known only by what a point costs.
#[derive(Clone, Copy, Debug)]
pub struct SwarmProblem<'a, Cost> {
    /// The least each coordinate may be.
    pub lows: &'a [f64],
    /// The most each coordinate may be.
    pub highs: &'a [f64],
    /// What a point costs; lower is better.
    pub cost: Cost,
}
