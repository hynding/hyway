use crate::math::statistics::shares;

/// Bayes' theorem: how likely each explanation is after seeing something, from how likely it was
/// before and how likely it makes what was seen; `getPosterior` in hyway/core. `None` when none of
/// them can explain it. What comes out is what to go in with when more is seen.
///
/// # Panics
/// When their lengths differ, with "there must be a likelihood for each prior".
#[must_use]
pub fn posterior(priors: &[f64], likelihoods: &[f64]) -> Option<Vec<f64>> {
    assert!(
        priors.len() == likelihoods.len(),
        "there must be a likelihood for each prior"
    );
    let pairs = priors.iter().zip(likelihoods);
    let joint: Vec<f64> = pairs
        .map(|(prior, likelihood)| prior * likelihood)
        .collect();
    shares(&joint)
}
