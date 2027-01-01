/// A network whose weights can be learnt.
pub trait TrainableNetwork {
    /// Its weights, neuron by neuron: the bias first, then one for each input.
    fn weights(&self) -> &[f64];

    /// The same network with other weights.
    #[must_use]
    fn with_weights(&self, weights: Vec<f64>) -> Self;

    /// How fast the cost of a sample and its target grows with each weight, when the weights are the
    /// given ones: the backpropagation of its kind.
    ///
    /// # Panics
    /// When the sample or its target has not as many numbers as the network has inputs or outputs.
    fn gradient(&self, weights: &[f64], example: (&[f64], &[f64])) -> Vec<f64>;
}
