use std::collections::BTreeMap;

use super::{HywayExport, HywayExpression, HywayField, HywayInput, HywaySentence};

/// One item of a hyway file: a heading with a kind, and what its blocks say.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayItem {
    /// The item's canonical phrase.
    pub phrase: String,
    /// The kind's symbol: `#`, `%`, `?`, `@`, `|`, `*`, `$`, `!`, `+` or `=`.
    pub kind: String,
    /// Whether the item is the game's own business (`~` before the symbol).
    pub is_private: bool,
    /// The prose between its heading and its first block, line by line.
    pub description: Vec<String>,
    /// What it takes.
    pub inputs: Vec<HywayInput>,
    /// The number a constant (`=`) stands for, as its heading writes it.
    pub value: Option<String>,
    /// The shape a constant holds, as its heading makes it.
    pub made: Option<HywayExpression>,
    /// The type of what it gives.
    pub provides: Option<String>,
    /// By language: the type it keeps what the item provides in, where `Providing` says one.
    pub provided_as: BTreeMap<String, String>,
    /// Its logic; what it refuses comes first.
    pub sentences: Vec<HywaySentence>,
    /// The fields of a shape or the words of a choice.
    pub fields: Vec<HywayField>,
    /// The cells of each row of a constant's table, its header first.
    pub rows: Vec<Vec<String>>,
    /// By language: the export the item wraps.
    pub wraps: BTreeMap<String, HywayExport>,
    /// By language: the item as written by hand, line by line, where it has a native block.
    pub native: BTreeMap<String, Vec<String>>,
}
