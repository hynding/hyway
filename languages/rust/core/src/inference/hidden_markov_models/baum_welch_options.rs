/// How long a model is put right.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BaumWelchOptions {
    /// Default 100.
    pub max_rounds: usize,
    /// The gain in log likelihood that counts as none. Default 0.000001.
    pub tolerance: f64,
}

impl Default for BaumWelchOptions {
    fn default() -> Self {
        Self {
            max_rounds: 100,
            tolerance: 1e-6,
        }
    }
}
