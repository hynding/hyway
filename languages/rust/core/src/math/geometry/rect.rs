/// Axis-aligned rectangle: `x`, `y` is one corner and `width`, `height` grow from it along each axis.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Rect {
    /// Horizontal position of the corner.
    pub x: i32,
    /// Vertical position of the corner.
    pub y: i32,
    /// Extent along x from the corner.
    pub width: i32,
    /// Extent along y from the corner.
    pub height: i32,
}
