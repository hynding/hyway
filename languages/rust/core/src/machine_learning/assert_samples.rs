/// Panics unless every sample has as many features, and at least one: see
/// [`feature_count`](super::feature_count).
pub(crate) fn assert_samples(samples: &[Vec<f64>]) {
    let first = samples.first().expect("samples must not be empty");
    assert!(!first.is_empty(), "samples must have at least one feature");
    assert!(
        samples.iter().all(|sample| sample.len() == first.len()),
        "every sample must have the same number of features"
    );
}
