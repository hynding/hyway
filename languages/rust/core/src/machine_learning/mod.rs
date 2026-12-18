mod assert_at_least;
mod feature_count;

/// Classification trees grown with Gini impurity.
pub mod decision_trees;
/// Anomaly scores from trees of random splits.
pub mod isolation_forests;
/// Votes of decision trees grown on bootstrap samples.
pub mod random_forests;

pub(crate) use assert_at_least::assert_at_least;
pub use feature_count::feature_count;
