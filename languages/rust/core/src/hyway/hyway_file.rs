use std::collections::BTreeMap;

use super::{HywayEngine, HywayItem, HywayStep};

/// A hyway file as read. Its `## Page` and `## Board` are not read yet.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayFile {
    /// The phrase of its first heading.
    pub title: String,
    /// The prose under its title, line by line.
    pub description: Vec<String>,
    /// Its items in order.
    pub items: Vec<HywayItem>,
    /// Its scenario blocks as written.
    pub scenarios: Vec<String>,
    /// The steps under its `## Steps`.
    pub steps: Vec<HywayStep>,
    /// The order its layout says its topics are written in.
    pub topics: Vec<String>,
    /// By language: the phrases it spells its own way.
    pub names: BTreeMap<String, BTreeMap<String, String>>,
    /// By language: the modules it builds only with a feature, by feature.
    pub features: BTreeMap<String, BTreeMap<String, String>>,
    /// By language: what it keeps hyway's own types in, where that is not what its map says.
    pub types: BTreeMap<String, BTreeMap<String, String>>,
    /// Whether it has a `## Page`, or draws the game's pictures: what it defines is then the
    /// page's own.
    pub is_page: bool,
    /// What its `## Engine` says a host reads and does.
    pub engine: Option<HywayEngine>,
}
