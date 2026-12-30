/// What one part of a page looks like.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayLookPart {
    /// The part, such as `header`.
    pub name: String,
    /// The state it looks so in, such as `hovered` or `status is won`; "" for always.
    pub state: String,
    /// What it says of itself, phrase by phrase.
    pub says: Vec<String>,
}
