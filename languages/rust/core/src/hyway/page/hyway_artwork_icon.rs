/// An icon of hyway's own that a game asks for.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayArtworkIcon {
    /// The icon's name, such as `new level`.
    pub name: String,
    /// The colour it is drawn in.
    pub colour: String,
}
