/// How a mixture is found.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GaussianMixtureOptions {
    /// How many bells to find.
    pub part_count: usize,
    /// Default 100.
    pub max_rounds: usize,
    /// The gain in log likelihood that counts as none. Default 0.000001.
    pub tolerance: f64,
}

impl GaussianMixtureOptions {
    /// The defaults for a number of parts.
    #[must_use]
    pub fn new(part_count: usize) -> Self {
        Self {
            part_count,
            max_rounds: 100,
            tolerance: 1e-6,
        }
    }
}
