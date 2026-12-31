use super::Vector;

/// A velocity after it hits a flat surface that faces along `normal`, a vector of any length: as
/// fast as before, and the same as before when it was not moving into the surface.
/// `getBouncedVector` in hyway/core.
#[must_use]
pub fn bounced_vector(velocity: Vector, normal: Vector) -> Vector {
    let approach = velocity.x * normal.x + velocity.y * normal.y;
    if approach >= 0.0 {
        return velocity;
    }
    let push = (2.0 * approach) / (normal.x * normal.x + normal.y * normal.y);
    Vector {
        x: velocity.x - push * normal.x,
        y: velocity.y - push * normal.y,
    }
}
