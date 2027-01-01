/// A sample next to the border between two labels, which holds it in place.
#[derive(Clone, Debug, PartialEq)]
pub struct SupportVector {
    /// Its feature values.
    pub sample: Vec<f64>,
    /// Above 0 for a sample of the first label, below 0 for one of the second.
    pub weight: f64,
}
