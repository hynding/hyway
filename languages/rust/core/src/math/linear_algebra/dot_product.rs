/// The products of the numbers at each place of two vectors, added up; `getDotProduct` in
/// hyway/core.
///
/// # Panics
/// When their lengths differ, with "vectors must have the same length".
#[must_use]
pub fn dot_product(vector: &[f64], other_vector: &[f64]) -> f64 {
    assert!(
        vector.len() == other_vector.len(),
        "vectors must have the same length"
    );
    let pairs = vector.iter().zip(other_vector);
    pairs.fold(0.0, |sum, (value, other)| sum + value * other)
}
