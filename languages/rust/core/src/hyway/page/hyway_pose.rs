/// A pose of a picture: frames that show one after the other.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPose {
    /// The pose's name.
    pub name: String,
    /// Its frames in order, the first of the picture being 0.
    pub frames: Vec<usize>,
    /// How many ticks each of them shows for.
    pub ticks_per_frame: usize,
    /// Whether it plays over and over; otherwise it stays at its last frame.
    pub is_looping: bool,
}
