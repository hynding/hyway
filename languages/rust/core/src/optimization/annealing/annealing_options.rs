/// How a simulated annealing cools down.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct AnnealingOptions {
    /// About the rise in cost taken often at the start; 0 takes none, which is hill climbing. Default 1.
    pub start_temperature: f64,
    /// What each step leaves of the temperature, from 0 to 1. Default 0.995.
    pub cooling_rate: f64,
    /// Default 1000.
    pub step_count: usize,
}

impl Default for AnnealingOptions {
    fn default() -> Self {
        Self {
            start_temperature: 1.0,
            cooling_rate: 0.995,
            step_count: 1000,
        }
    }
}
