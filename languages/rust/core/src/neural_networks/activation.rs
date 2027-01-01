/// What a neuron makes of the sum of what it is told: bends it, so that layers can do more than one.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Activation {
    /// The sum, or 0 when it is below.
    Relu,
    /// From 0 to 1.
    Sigmoid,
    /// From -1 to 1.
    #[default]
    Tanh,
}

impl Activation {
    /// What a neuron tells when `sum` is what it is told; `getActivationOutput` in hyway/core.
    pub(super) fn output(self, sum: f64) -> f64 {
        match self {
            Self::Relu => sum.max(0.0),
            Self::Sigmoid => 1.0 / (1.0 + (-sum).exp()),
            Self::Tanh => sum.tanh(),
        }
    }

    /// How fast what a neuron tells changes with what it is told, when it tells `output`;
    /// `getActivationSlope` in hyway/core.
    pub(super) fn slope(self, output: f64) -> f64 {
        match self {
            Self::Relu if output > 0.0 => 1.0,
            Self::Relu => 0.0,
            Self::Sigmoid => output * (1.0 - output),
            Self::Tanh => 1.0 - output * output,
        }
    }
}
