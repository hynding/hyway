use super::{HywayLookColour, HywayLookPart};

/// How a page looks, as its `## Look` says it.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayLook {
    /// The colours it gives names.
    pub colours: Vec<HywayLookColour>,
    /// How its parts lie; "" for one under the other.
    pub layout: String,
    /// What each part says of itself.
    pub parts: Vec<HywayLookPart>,
}
