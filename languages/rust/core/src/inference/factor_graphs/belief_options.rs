/// How long beliefs are passed on.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BeliefOptions {
    /// Default 100.
    pub max_rounds: usize,
    /// The change of a chance that counts as none. Default 0.000001.
    pub tolerance: f64,
}

impl Default for BeliefOptions {
    fn default() -> Self {
        Self {
            max_rounds: 100,
            tolerance: 1e-6,
        }
    }
}
