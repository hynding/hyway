use crate::assertions::assert_between;

/// How a map learns and grows.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GrowingMapOptions {
    /// How far the map spreads, above 0 and below 1: the higher, the more nodes. Default 0.5.
    pub spread_factor: f64,
    /// The share of the way a node moves for the first sample; it falls to 0. Default 0.3.
    pub learning_rate: f64,
    /// Times each sample is used while the map grows. Default 10.
    pub growing_epoch_count: usize,
    /// Times each sample is used after that, to smooth the map. Default 10.
    pub smoothing_epoch_count: usize,
}

impl Default for GrowingMapOptions {
    fn default() -> Self {
        Self {
            spread_factor: 0.5,
            learning_rate: 0.3,
            growing_epoch_count: 10,
            smoothing_epoch_count: 10,
        }
    }
}

impl GrowingMapOptions {
    /// Panics with the messages of hyway/core when an option is unusable.
    pub(super) fn assert_usable(&self) {
        assert!(
            self.spread_factor > 0.0 && self.spread_factor < 1.0,
            "spread factor must be above 0 and below 1"
        );
        assert_between(self.learning_rate, (0.0, 1.0), "learning rate");
    }
}
