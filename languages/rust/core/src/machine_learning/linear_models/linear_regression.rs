use super::LinearModel;
use crate::assertions::assert_between;
use crate::machine_learning::TrainingSet;
use crate::math::linear_algebra::{dot_product, linear_solution, transposed_matrix};
use crate::math::statistics::mean;

/// The mean of the values, and how far each is from it.
fn centred(values: &[f64]) -> (f64, Vec<f64>) {
    let middle = mean(values);
    (middle, values.iter().map(|value| value - middle).collect())
}

/// Linear regression: the model with the least squared error on the training set, solved for at
/// once; `getLinearRegression` in hyway/core. A `ridge` above 0 keeps the weights small (ridge
/// regression), which helps when features tell nearly the same; 0 is plain linear regression.
///
/// # Panics
/// When the training set is unusable, the ridge is below 0 ("ridge must be between 0 and
/// Infinity"), or features tell exactly the same and there is no ridge ("the features depend on one
/// another: give a ridge above 0").
#[must_use]
pub fn linear_regression(training_set: TrainingSet<'_, f64>, ridge: f64) -> LinearModel {
    training_set.feature_count();
    assert_between(ridge, (0.0, f64::INFINITY), "ridge");
    // Around the means the bias drops out, so the ridge does not pull on it.
    let (means, features): (Vec<f64>, Vec<Vec<f64>>) = transposed_matrix(training_set.samples)
        .iter()
        .map(|values| centred(values))
        .unzip();
    let (label_mean, labels) = centred(training_set.labels);
    let products_of = |feature: &Vec<f64>| -> Vec<f64> {
        let others = features.iter();
        others.map(|other| dot_product(feature, other)).collect()
    };
    let mut products: Vec<Vec<f64>> = features.iter().map(products_of).collect();
    for (place, row) in products.iter_mut().enumerate() {
        row[place] += ridge;
    }
    let constants: Vec<f64> = features
        .iter()
        .map(|feature| dot_product(feature, &labels))
        .collect();
    let weights = linear_solution(&products, &constants)
        .expect("the features depend on one another: give a ridge above 0");
    let pairs = means.iter().zip(&weights);
    let bias = pairs.fold(label_mean, |rest, (mean, weight)| rest - mean * weight);
    LinearModel { weights, bias }
}
