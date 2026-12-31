use super::Vector;

/// A vector made `scale` times as long; one below 0 turns it around. `getScaledVector` in
/// hyway/core.
#[must_use]
pub fn scaled_vector(vector: Vector, scale: f64) -> Vector {
    Vector {
        x: vector.x * scale,
        y: vector.y * scale,
    }
}
