/// How a gradient descent goes down.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GradientDescentOptions {
    /// How far a step goes for the slope it stands on. Default 0.1.
    pub learning_rate: f64,
    /// How much of its last step a step keeps, from 0 to 1. Default 0.
    pub momentum: f64,
    /// Default 1000.
    pub max_steps: usize,
    /// The steepness that counts as level. Default 0.000001.
    pub tolerance: f64,
}

impl Default for GradientDescentOptions {
    fn default() -> Self {
        Self {
            learning_rate: 0.1,
            momentum: 0.0,
            max_steps: 1000,
            tolerance: 1e-6,
        }
    }
}
