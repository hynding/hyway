use std::collections::BTreeMap;

use super::ShapeKind;

/// One line of a picture as read.
pub struct PictureShape<'l> {
    pub kind: ShapeKind,
    /// What its kind takes: a path's curves, a line's points, a text's words, a part's name.
    pub subject: &'l str,
    /// Its numbers by the word that follows them (`across`, `round`, `thick`).
    pub measures: BTreeMap<&'l str, &'l str>,
    /// What else is said of it.
    pub says: Vec<&'l str>,
    /// The line it was read from, for what has to be said about it.
    pub line: &'l str,
}

impl PictureShape<'_> {
    /// How much it says for `measure`, "0" when it says nothing.
    pub fn measured(&self, measure: &str) -> &str {
        self.measures.get(measure).copied().unwrap_or("0")
    }
}
