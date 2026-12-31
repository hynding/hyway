//! Writes the pictures of a game's `ui/svg/`, in SVG, from the lines that draw them.

mod amounts;
mod filled_blanks;
mod icon_lines;
mod paint_attributes;
mod parsed_shape;
mod picture_drawer;
mod picture_line;
mod picture_lines;
mod picture_names;
mod picture_paints;
mod picture_shape;
mod picture_size;
mod picture_svg;
mod picture_table;
mod shape_kind;
mod shape_outline;
mod shape_transform;

pub use filled_blanks::filled_blanks;
pub use icon_lines::icon_lines;
pub use picture_names::picture_names;
pub use picture_size::PictureSize;
pub use picture_svg::picture_svg;
pub use picture_table::PictureTable;

use amounts::{amount, is_amount, is_blank, is_place};
use paint_attributes::paint_attributes;
use parsed_shape::parsed_shape;
use picture_drawer::PictureDrawer;
use picture_line::PictureLine;
use picture_lines::picture_lines;
use picture_paints::PicturePaints;
use picture_shape::PictureShape;
use shape_kind::ShapeKind;
use shape_outline::shape_outline;
use shape_transform::{shape_transform, ShapeTransform};

use super::refusal;
use crate::hyway::HywayError;

const INDENT: &str = "  ";

/// What says that a line of a picture is none hyway can draw.
fn picture_refusal(line: &str) -> HywayError {
    refusal(format!("hyway cannot draw \"{line}\""))
}
