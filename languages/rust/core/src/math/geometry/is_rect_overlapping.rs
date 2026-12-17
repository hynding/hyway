use super::Rect;

/// True when two rectangles share some area; rectangles that only touch at an edge do not overlap.
#[must_use]
pub fn is_rect_overlapping(a: Rect, b: Rect) -> bool {
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}
