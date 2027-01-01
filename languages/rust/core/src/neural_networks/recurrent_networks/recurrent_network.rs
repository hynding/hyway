use super::{RecurrentNetworkOptions, SettledState};
use crate::assertions::assert_at_least;
use crate::math::count_as_number;
use crate::math::random::Rng;
use crate::neural_networks::neuron::{assert_sample, output_errors, random_weights, weighted_sum};
use crate::neural_networks::TrainableNetwork;

/// Neurons that are each told what all of them tell, over and over, until it stays the same.
#[derive(Clone, Debug, PartialEq)]
pub struct RecurrentNetwork {
    /// How many neurons there are, and what they make of their sums.
    pub layout: RecurrentNetworkOptions,
    /// Neuron by neuron: its bias, then a weight for each neuron, itself included.
    pub weights: Vec<f64>,
}

impl RecurrentNetwork {
    /// A network that knows nothing yet: random weights, small enough that it is sure to settle;
    /// `getRecurrentNetwork` in hyway/core.
    ///
    /// # Panics
    /// When there are no inputs or no outputs, with a message that names it.
    pub fn new(layout: RecurrentNetworkOptions, rng: &mut impl Rng) -> Self {
        assert_at_least(layout.input_count, 1, "input count");
        assert_at_least(layout.output_count, 1, "output count");
        let neuron_count = layout.neuron_count();
        let bound = 1.0 / count_as_number(neuron_count);
        let weights = random_weights((neuron_count, neuron_count), bound, rng);
        Self { layout, weights }
    }

    /// What the neurons tell of a sample, all of them, once it stays the same; `getSettledState` in
    /// hyway/core. The outputs of the network are the last ones.
    ///
    /// # Panics
    /// When the sample does not fit, with "sample must have as many features as the network has
    /// inputs".
    #[must_use]
    pub fn settled_state(&self, sample: &[f64]) -> SettledState {
        self.state_by(&self.weights, sample)
    }

    /// Recurrent backpropagation (Almeida's and Pineda's): how fast half the squared error of a
    /// sample grows with each weight of a network that settles; `getRecurrentBackpropagation` in
    /// hyway/core. The errors settle too, in a network that runs the other way round.
    ///
    /// # Panics
    /// When the sample does not fit, as [`RecurrentNetwork::settled_state`] does, or the target, with
    /// "target must have as many numbers as the network has outputs".
    #[must_use]
    pub fn backpropagation(&self, sample: &[f64], target: &[f64]) -> Vec<f64> {
        self.gradient(&self.weights, (sample, target))
    }

    fn state_by(&self, weights: &[f64], sample: &[f64]) -> SettledState {
        assert_sample(sample, self.layout.input_count);
        let neuron_count = self.layout.neuron_count();
        SettledState::of(neuron_count, |values| {
            let rows = weights.chunks(neuron_count + 1).enumerate();
            let outputs = rows.map(|(neuron, row)| {
                let given = sample.get(neuron).copied().unwrap_or(0.0);
                let activation = self.layout.activation;
                activation.output(weighted_sum(row, values) + given)
            });
            outputs.collect()
        })
    }
}

impl TrainableNetwork for RecurrentNetwork {
    fn weights(&self) -> &[f64] {
        &self.weights
    }

    fn with_weights(&self, weights: Vec<f64>) -> Self {
        let layout = self.layout;
        Self { layout, weights }
    }

    fn gradient(&self, weights: &[f64], (sample, target): (&[f64], &[f64])) -> Vec<f64> {
        let values = self.state_by(weights, sample).values;
        let first_output = values.len() - self.layout.output_count;
        let mut own_errors = vec![0.0; first_output];
        own_errors.extend(output_errors(&values[first_output..], target));
        let errors = SettledState::of(values.len(), |current| {
            let rows = current.iter().zip(weights.chunks(values.len() + 1));
            let sums = rows.fold(own_errors.clone(), |sums, (error, row)| {
                let pairs = sums.iter().zip(&row[1..]);
                pairs.map(|(sum, weight)| sum + error * weight).collect()
            });
            let pairs = sums.iter().zip(&values);
            let activation = self.layout.activation;
            pairs
                .map(|(sum, &value)| activation.slope(value) * sum)
                .collect()
        });
        let rows = errors.values.iter().map(|error| {
            let by_value = values.iter().map(move |value| error * value);
            [*error].into_iter().chain(by_value)
        });
        rows.flatten().collect()
    }
}
