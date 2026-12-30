/// A picture a game draws. One that says no size is a part that others draw.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayArtworkPicture {
    /// Its name, with blanks when it is a family with a table: `tile {value}`.
    pub name: String,
    /// The lines that draw it, and first those of its table.
    pub lines: Vec<String>,
}
