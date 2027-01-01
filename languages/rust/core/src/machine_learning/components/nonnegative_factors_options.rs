/// How many times to put the factors right, unless the options say otherwise.
const DEFAULT_ROUND_COUNT: usize = 200;

/// How a matrix is taken apart.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct NonnegativeFactorsOptions {
    /// How many parts to find.
    pub part_count: usize,
    /// How many times to put the factors right. Default 200.
    pub round_count: usize,
}

impl NonnegativeFactorsOptions {
    /// The defaults for a number of parts.
    #[must_use]
    pub fn new(part_count: usize) -> Self {
        Self {
            part_count,
            round_count: DEFAULT_ROUND_COUNT,
        }
    }
}
