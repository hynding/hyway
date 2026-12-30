/// A colour a page's look gives a name.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayLookColour {
    /// The name it goes by in the look.
    pub name: String,
    /// The colour, such as `#4a752c`.
    pub value: String,
}
