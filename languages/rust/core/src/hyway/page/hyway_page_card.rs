/// A card of a page's guide.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageCard {
    /// What the player meets.
    pub picture: String,
    /// The key that does something about it.
    pub key: String,
    /// What the key does.
    pub text: String,
}
