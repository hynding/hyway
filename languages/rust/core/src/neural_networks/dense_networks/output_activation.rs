use crate::math::statistics::softmax;
use crate::neural_networks::Activation;

/// What the last layer makes of its sums, and with it what it is trained for.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum OutputActivation {
    /// Numbers as they are.
    #[default]
    Identity,
    /// A chance for each on its own.
    Sigmoid,
    /// Chances that add up to 1.
    Softmax,
}

impl OutputActivation {
    /// What the layer tells when `sums` is what it is told.
    pub(super) fn outputs(self, sums: Vec<f64>) -> Vec<f64> {
        match self {
            Self::Identity => sums,
            Self::Sigmoid => {
                let sums = sums.into_iter();
                sums.map(|sum| Activation::Sigmoid.output(sum)).collect()
            }
            Self::Softmax => softmax(&sums),
        }
    }

    /// What an output costs beside its target.
    pub(super) fn cost(self, output: f64, target: f64) -> f64 {
        match self {
            Self::Identity => (output - target) * (output - target) / 2.0,
            Self::Sigmoid => surprise(target, output) + surprise(1.0 - target, 1.0 - output),
            Self::Softmax => surprise(target, output),
        }
    }
}

/// How surprising something is when it had a chance, as far as it happened.
fn surprise(happened: f64, chance: f64) -> f64 {
    if happened == 0.0 {
        0.0
    } else {
        -happened * chance.ln()
    }
}
