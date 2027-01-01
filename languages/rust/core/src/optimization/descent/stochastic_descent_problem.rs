/// Something to make low on average over many samples, known by its slope for each of them.
#[derive(Clone, Copy, Debug)]
pub struct StochasticDescentProblem<'a, SampleGradient> {
    /// The point to go down from.
    pub start: &'a [f64],
    /// How many samples there are.
    pub sample_count: usize,
    /// The slope at a point for one sample, numbered from 0.
    pub sample_gradient: SampleGradient,
}
