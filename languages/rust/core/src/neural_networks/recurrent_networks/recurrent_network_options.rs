use crate::neural_networks::Activation;

/// How many neurons there are of each kind, and what they make of their sums.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct RecurrentNetworkOptions {
    /// Neurons that are told a feature of the sample each; they come first.
    pub input_count: usize,
    /// Neurons between. Default 0.
    pub hidden_count: usize,
    /// Neurons whose output is the network's; they come last.
    pub output_count: usize,
    /// Default tanh.
    pub activation: Activation,
}

impl RecurrentNetworkOptions {
    /// The defaults for a number of inputs and outputs.
    #[must_use]
    pub fn new(input_count: usize, output_count: usize) -> Self {
        Self {
            input_count,
            hidden_count: 0,
            output_count,
            activation: Activation::default(),
        }
    }

    /// How many neurons there are of all kinds.
    pub(super) fn neuron_count(&self) -> usize {
        self.input_count + self.hidden_count + self.output_count
    }
}
