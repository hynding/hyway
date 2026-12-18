/// The number of features every sample has.
///
/// # Panics
/// When there are no samples ("samples must not be empty"), the first has no features
/// ("samples must have at least one feature") or they disagree
/// ("every sample must have the same number of features").
#[must_use]
pub fn feature_count(samples: &[Vec<f64>]) -> usize {
    let first = samples.first().expect("samples must not be empty");
    assert!(!first.is_empty(), "samples must have at least one feature");
    assert!(
        samples.iter().all(|sample| sample.len() == first.len()),
        "every sample must have the same number of features"
    );
    first.len()
}
