/// How a stochastic gradient descent goes down.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct StochasticDescentOptions {
    /// How far a step goes for the slope it stands on. Default 0.01.
    pub learning_rate: f64,
    /// How much of its last step a step keeps, from 0 to 1. Default 0.
    pub momentum: f64,
    /// Times each sample is used. Default 10.
    pub epoch_count: usize,
    /// Samples whose slopes a step takes the mean of. Default 1.
    pub batch_size: usize,
}

impl Default for StochasticDescentOptions {
    fn default() -> Self {
        Self {
            learning_rate: 0.01,
            momentum: 0.0,
            epoch_count: 10,
            batch_size: 1,
        }
    }
}
