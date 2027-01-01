/// How value iteration goes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ValueIterationOptions {
    /// What a reward one step later is worth, from 0 to 1. Default 0.9.
    pub discount: f64,
    /// Default 1000.
    pub max_rounds: usize,
    /// The change of a value that counts as none. Default 0.000001.
    pub tolerance: f64,
}

impl Default for ValueIterationOptions {
    fn default() -> Self {
        Self {
            discount: 0.9,
            max_rounds: 1000,
            tolerance: 1e-6,
        }
    }
}
