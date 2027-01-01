use crate::optimization::descent::GradientDescentOptions;

/// How a logistic regression is found.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct LogisticRegressionOptions {
    /// The gradient descent that finds it.
    pub descent: GradientDescentOptions,
    /// How strongly the weights are kept small. Default 0.
    pub penalty: f64,
}
