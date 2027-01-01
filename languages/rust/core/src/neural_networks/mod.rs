mod activation;
mod network_training;
mod neuron;
mod trainable_network;
mod trained_network;

/// Networks that go from layer to layer.
pub mod dense_networks;
/// Maps that spread over samples.
pub mod growing_maps;
/// Networks that run until they stay the same.
pub mod recurrent_networks;
/// Prototypes that stand for labels.
pub mod vector_quantization;

pub use activation::Activation;
pub use network_training::NetworkTraining;
pub use trainable_network::TrainableNetwork;
pub use trained_network::trained_network;
