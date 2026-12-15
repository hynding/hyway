/// Axis-aligned rectangle: `x`, `y` is one corner and `width`, `height` grow from it along each axis.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}
