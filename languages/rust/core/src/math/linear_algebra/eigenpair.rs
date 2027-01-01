/// A direction that a matrix stretches without turning it.
#[derive(Clone, Debug, PartialEq)]
pub struct Eigenpair {
    /// How many times as long the vector gets.
    pub value: f64,
    /// Of length 1, its largest number above 0.
    pub vector: Vec<f64>,
}
