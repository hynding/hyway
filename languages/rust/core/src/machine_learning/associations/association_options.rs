/// Which association rules are worth giving.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct AssociationOptions {
    /// The least share of the baskets a rule holds in, above 0. Default 0.1.
    pub min_support: f64,
    /// The least confidence. Default 0.5.
    pub min_confidence: f64,
}

impl Default for AssociationOptions {
    fn default() -> Self {
        Self {
            min_support: 0.1,
            min_confidence: 0.5,
        }
    }
}
