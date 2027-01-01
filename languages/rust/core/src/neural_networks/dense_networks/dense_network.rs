use super::layer::Layer;
use super::DenseNetworkOptions;
use crate::assertions::assert_at_least;
use crate::machine_learning::TrainingSet;
use crate::math::count_as_number;
use crate::math::random::Rng;
use crate::math::statistics::mean;
use crate::neural_networks::neuron::{
    assert_sample, assert_target, output_errors, random_weights, weighted_sum,
};
use crate::neural_networks::TrainableNetwork;

const SPREAD: f64 = 6.0;

/// Layers of neurons, each of which is told what all neurons of the layer before tell.
#[derive(Clone, Debug, PartialEq)]
pub struct DenseNetwork {
    /// How it is laid out.
    pub layout: DenseNetworkOptions,
    /// Layer by layer, and neuron by neuron: its bias, then a weight for each neuron it listens to.
    pub weights: Vec<f64>,
}

impl DenseNetwork {
    /// A network that knows nothing yet: random weights, small enough that what the layers tell
    /// neither grows nor fades from one to the next (Glorot's), and no bias; `getDenseNetwork` in
    /// hyway/core.
    ///
    /// # Panics
    /// When there are fewer than two layers or one without neurons, with a message that names it.
    pub fn new(layout: DenseNetworkOptions, rng: &mut impl Rng) -> Self {
        assert_at_least(layout.layer_sizes.len(), 2, "layer count");
        for &size in &layout.layer_sizes {
            assert_at_least(size, 1, "layer size");
        }
        let mut weights = Vec::new();
        for layer in Layer::all(&layout.layer_sizes) {
            let bound = (SPREAD / count_as_number(layer.input_count + layer.neuron_count)).sqrt();
            let sizes = (layer.neuron_count, layer.input_count);
            weights.extend(random_weights(sizes, bound, rng));
        }
        Self { layout, weights }
    }

    /// What each layer tells of a sample: the sample itself first, the outputs of the network last;
    /// `getLayerOutputs` in hyway/core.
    ///
    /// # Panics
    /// When the sample does not fit, with "sample must have as many features as the network has
    /// inputs".
    #[must_use]
    pub fn layer_outputs(&self, sample: &[f64]) -> Vec<Vec<f64>> {
        self.outputs_by(&self.weights, sample)
    }

    /// What the last layer tells of a sample; `getNetworkOutput` in hyway/core.
    ///
    /// # Panics
    /// As [`DenseNetwork::layer_outputs`] does.
    #[must_use]
    pub fn output(&self, sample: &[f64]) -> Vec<f64> {
        self.layer_outputs(sample).pop().unwrap_or_default()
    }

    /// Backpropagation: how fast the cost of a sample grows with each weight; `getBackpropagation` in
    /// hyway/core. Goes back from the outputs, and tells every layer its share in the errors of the
    /// layer after it.
    ///
    /// # Panics
    /// When the sample does not fit, as [`DenseNetwork::layer_outputs`] does, or the target, with
    /// "target must have as many numbers as the network has outputs".
    #[must_use]
    pub fn backpropagation(&self, sample: &[f64], target: &[f64]) -> Vec<f64> {
        self.gradient(&self.weights, (sample, target))
    }

    /// What training makes low: the mean over the samples of half the squared error, or of how
    /// surprising the targets are when the outputs are chances (cross entropy); `getNetworkCost` in
    /// hyway/core.
    ///
    /// # Panics
    /// When there are no samples, or as [`DenseNetwork::backpropagation`] does.
    #[must_use]
    pub fn cost(&self, training_set: TrainingSet<'_, Vec<f64>>) -> f64 {
        let examples = training_set.samples.iter().zip(training_set.labels);
        let costs: Vec<f64> = examples
            .map(|(sample, target)| self.sample_cost(sample, target))
            .collect();
        mean(&costs)
    }

    fn sample_cost(&self, sample: &[f64], target: &[f64]) -> f64 {
        let outputs = self.output(sample);
        assert_target(&outputs, target);
        let activation = self.layout.output_activation;
        let pairs = outputs.iter().zip(target);
        pairs.fold(0.0, |cost, (&output, &target)| {
            cost + activation.cost(output, target)
        })
    }

    /// What each layer tells when the weights are the given ones.
    fn outputs_by(&self, weights: &[f64], sample: &[f64]) -> Vec<Vec<f64>> {
        let DenseNetworkOptions {
            layer_sizes,
            hidden_activation,
            output_activation,
        } = &self.layout;
        assert_sample(sample, layer_sizes[0]);
        let layers = Layer::all(layer_sizes);
        let mut outputs = vec![sample.to_vec()];
        for (index, layer) in layers.iter().enumerate() {
            let rows = weights[layer.places()].chunks(layer.row_length());
            let sums = rows.map(|row| weighted_sum(row, &outputs[index]));
            outputs.push(if index + 1 == layers.len() {
                output_activation.outputs(sums.collect())
            } else {
                sums.map(|sum| hidden_activation.output(sum)).collect()
            });
        }
        outputs
    }
}

impl TrainableNetwork for DenseNetwork {
    fn weights(&self) -> &[f64] {
        &self.weights
    }

    fn with_weights(&self, weights: Vec<f64>) -> Self {
        let layout = self.layout.clone();
        Self { layout, weights }
    }

    fn gradient(&self, weights: &[f64], (sample, target): (&[f64], &[f64])) -> Vec<f64> {
        let outputs = self.outputs_by(weights, sample);
        let mut gradient = vec![0.0; weights.len()];
        // Every kind of output comes with the cost whose slope at the sums of the last layer is this.
        let mut errors = output_errors(&outputs[outputs.len() - 1], target);
        let layers = Layer::all(&self.layout.layer_sizes);
        for (layer, inputs) in layers.iter().zip(&outputs).rev() {
            let rows = weights[layer.places()].chunks(layer.row_length());
            let slopes = gradient[layer.places()].chunks_mut(layer.row_length());
            let mut shares = vec![0.0; inputs.len()];
            for ((row, slopes), error) in rows.zip(slopes).zip(&errors) {
                add_error(*error, (row, inputs), (slopes, &mut shares));
            }
            let activation = self.layout.hidden_activation;
            let pairs = shares.iter().zip(inputs);
            errors = pairs
                .map(|(share, &input)| share * activation.slope(input))
                .collect();
        }
        gradient
    }
}

/// Tells how the cost grows with each weight of a neuron that is off by `error`, and adds what each
/// of its inputs has a share in.
fn add_error(
    error: f64,
    (weights, inputs): (&[f64], &[f64]),
    (slopes, shares): (&mut [f64], &mut [f64]),
) {
    slopes[0] = error;
    for (place, input) in inputs.iter().enumerate() {
        slopes[place + 1] = error * input;
        shares[place] += error * weights[place + 1];
    }
}
