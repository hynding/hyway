/// How prototypes are learnt.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct VectorQuantizationOptions {
    /// How many prototypes each label gets, as far as it has samples. Default 1.
    pub prototypes_per_label: usize,
    /// The share of the way a prototype moves for the first sample; it falls to 0. Default 0.3.
    pub learning_rate: f64,
    /// Times each sample is used. Default 20.
    pub epoch_count: usize,
}

impl Default for VectorQuantizationOptions {
    fn default() -> Self {
        Self {
            prototypes_per_label: 1,
            learning_rate: 0.3,
            epoch_count: 20,
        }
    }
}
