use super::{scaled_vector, vector_length, Vector};

/// A vector that points the same way and is at most `max_length` long: a speed held to a limit, or
/// a place kept within a circle around 0,0. `getLimitedVector` in hyway/core.
///
/// # Panics
/// When `max_length` is below 0, with "max length must be at least 0".
#[must_use]
pub fn limited_vector(vector: Vector, max_length: f64) -> Vector {
    assert!(max_length >= 0.0, "max length must be at least 0");
    let length = vector_length(vector);
    if length > max_length {
        scaled_vector(vector, max_length / length)
    } else {
        vector
    }
}
