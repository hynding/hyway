/// A place, a move or a speed in the plane, in fractions of any unit; y grows downward.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Vector {
    /// How far across, to the right.
    pub x: f64,
    /// How far down.
    pub y: f64,
}
