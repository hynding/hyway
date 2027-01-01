use super::HiddenMarkovModel;

/// A model put right by what was seen.
#[derive(Clone, Debug, PartialEq)]
pub struct BaumWelchResult {
    /// The model as it stands.
    pub model: HiddenMarkovModel,
    /// The logarithm of the chance of the sequences by the model of the round before the last.
    pub log_likelihood: f64,
    /// Whether another round would gain nothing.
    pub is_settled: bool,
}
