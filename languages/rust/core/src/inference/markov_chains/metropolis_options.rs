use crate::assertions::assert_at_least;

/// Which states of the walk to keep.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct MetropolisOptions {
    /// How many to keep. Default 1000.
    pub sample_count: usize,
    /// How many steps to take before the first is kept, to get away from the start. Default 100.
    pub burn_in_count: usize,
    /// How many steps to take for each that is kept. Default 1.
    pub steps_per_sample: usize,
}

impl Default for MetropolisOptions {
    fn default() -> Self {
        Self {
            sample_count: 1000,
            burn_in_count: 100,
            steps_per_sample: 1,
        }
    }
}

impl MetropolisOptions {
    /// Panics with the messages of hyway/core when an option is unusable.
    pub(super) fn assert_usable(&self) {
        assert_at_least(self.sample_count, 1, "sample count");
        assert_at_least(self.steps_per_sample, 1, "steps per sample");
    }
}
