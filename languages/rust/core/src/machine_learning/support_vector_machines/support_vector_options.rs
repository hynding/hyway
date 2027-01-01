/// How a support vector machine is trained.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SupportVectorOptions {
    /// What a sample on the wrong side costs: the lower, the softer the border. Default 1.
    pub penalty: f64,
    /// How far from the best the border may stay. Default 0.001.
    pub tolerance: f64,
    /// Default 10000.
    pub max_steps: usize,
}

impl Default for SupportVectorOptions {
    fn default() -> Self {
        Self {
            penalty: 1.0,
            tolerance: 1e-3,
            max_steps: 10_000,
        }
    }
}
