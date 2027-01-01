/// Items often found in one basket.
#[derive(Clone, Debug, PartialEq)]
pub struct ItemSet<T> {
    /// In order of first appearance.
    pub items: Vec<T>,
    /// The share of the baskets that hold them all.
    pub support: f64,
}
