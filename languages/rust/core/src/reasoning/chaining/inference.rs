/// A fact that follows.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Inference<F> {
    /// What follows.
    pub fact: F,
    /// The index of the rule it follows by.
    pub rule: usize,
}
