use super::Direction;

/// The degrees clockwise from right to `direction`: how far a picture that faces right is turned;
/// `getDirectionDegrees` in hyway/core.
#[must_use]
pub fn direction_degrees(direction: Direction) -> usize {
    match direction {
        Direction::Right => 0,
        Direction::Down => 90,
        Direction::Left => 180,
        Direction::Up => 270,
    }
}
