use super::OutputActivation;
use crate::neural_networks::Activation;

/// How a network is laid out.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DenseNetworkOptions {
    /// How many inputs there are, then how many neurons each layer has; the last ones are the
    /// outputs.
    pub layer_sizes: Vec<usize>,
    /// What the layers before the last make of their sums. Default tanh.
    pub hidden_activation: Activation,
    /// What the last layer makes of its sums. Default identity.
    pub output_activation: OutputActivation,
}

impl DenseNetworkOptions {
    /// The defaults for layers of these sizes.
    #[must_use]
    pub fn new(layer_sizes: Vec<usize>) -> Self {
        Self {
            layer_sizes,
            hidden_activation: Activation::default(),
            output_activation: OutputActivation::default(),
        }
    }
}
