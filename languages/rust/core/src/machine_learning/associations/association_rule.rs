/// That baskets with the `given` items often hold the `implied` ones too.
#[derive(Clone, Debug, PartialEq)]
pub struct AssociationRule<T> {
    /// What is in the basket.
    pub given: Vec<T>,
    /// What is often there too.
    pub implied: Vec<T>,
    /// The share of all baskets that hold both.
    pub support: f64,
    /// The share that hold the implied items of the baskets that hold the given ones.
    pub confidence: f64,
    /// How many times as often as in any basket; 1 when they have nothing to do with one another.
    pub lift: f64,
}
