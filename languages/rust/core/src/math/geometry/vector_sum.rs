use super::Vector;

/// Two vectors one after the other: a place moved by a step; `getVectorSum` in hyway/core.
#[must_use]
pub fn vector_sum(vector: Vector, other_vector: Vector) -> Vector {
    Vector {
        x: vector.x + other_vector.x,
        y: vector.y + other_vector.y,
    }
}
