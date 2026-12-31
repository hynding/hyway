use super::Vector;

/// How long a vector is; `getVectorLength` in hyway/core. It is the root of the squares and not
/// `hypot`, whose last digit differs from one platform to the next.
#[must_use]
pub fn vector_length(vector: Vector) -> f64 {
    (vector.x * vector.x + vector.y * vector.y).sqrt()
}
