/// How an ant colony looks for a tour.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct AntColonyOptions {
    /// Ants sent out each round; one per place when `None` (the default).
    pub ant_count: Option<usize>,
    /// Default 100.
    pub round_count: usize,
    /// The share of every trail that fades each round, from 0 to 1. Default 0.5.
    pub evaporation: f64,
    /// How much an ant minds the trails. Default 1.
    pub trail_weight: f64,
    /// How much an ant minds how near a place is. Default 3.
    pub nearness_weight: f64,
}

impl Default for AntColonyOptions {
    fn default() -> Self {
        Self {
            ant_count: None,
            round_count: 100,
            evaporation: 0.5,
            trail_weight: 1.0,
            nearness_weight: 3.0,
        }
    }
}
