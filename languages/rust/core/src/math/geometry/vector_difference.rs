use super::Vector;

/// The way to `vector` from `other_vector`; `getVectorDifference` in hyway/core.
#[must_use]
pub fn vector_difference(vector: Vector, other_vector: Vector) -> Vector {
    Vector {
        x: vector.x - other_vector.x,
        y: vector.y - other_vector.y,
    }
}
