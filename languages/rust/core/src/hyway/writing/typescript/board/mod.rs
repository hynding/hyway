//! Writes the `draw` sentences of a page's board as the sprites of a scene.

mod drawing_code;
mod motion_fields;
mod picture_fields;
mod picture_places;
mod pose_name;

pub use drawing_code::drawing_code;
pub use picture_places::{picture_path, picture_url, sized_picture};
pub use pose_name::pose_name;

use motion_fields::motion_fields;
use picture_fields::picture_fields;

use super::ExpressionWriter;
use crate::hyway::page::HywayDrawing;

/// The type of the place of a picture.
const POINT: &str = "grid point";

/// A `draw` sentence as it is being written.
struct Drawn<'d, 's, 'g> {
    drawing: &'d HywayDrawing,
    /// The sentence as the file has it.
    text: &'d str,
    /// Whether it is drawn only under a condition, which may say that its place is there.
    is_guarded: bool,
    expressions: &'d ExpressionWriter<'s, 'g>,
}

/// Whether a name is an object's key as it is.
pub fn is_plain_key(name: &str) -> bool {
    !name.is_empty() && name.chars().all(|c| c.is_ascii_lowercase())
}
