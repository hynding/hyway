use super::HywayPose;

/// What a page file's `## Pictures` says of one.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPicture {
    /// The picture's name.
    pub name: String,
    /// How wide a frame of it is, as written.
    pub width: String,
    /// How high a frame of it is, as written.
    pub height: String,
    /// How many frames its file holds side by side.
    pub frames: usize,
    /// The poses its frames show.
    pub poses: Vec<HywayPose>,
}
