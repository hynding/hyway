use std::collections::BTreeMap;

use super::HywayLanguage;

/// The text of the files a game is written from.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywaySources {
    /// Each language's map.
    pub maps: BTreeMap<HywayLanguage, String>,
    /// The game file.
    pub game: String,
    /// The game's topics: the item's own and any whose items it does.
    pub topics: Vec<String>,
    /// The wrappings.
    pub wrappings: Vec<String>,
}
