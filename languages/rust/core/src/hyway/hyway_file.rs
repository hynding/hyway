use std::collections::BTreeMap;

use super::page::{HywayArtwork, HywayLook, HywayPage, HywayPicture};
use super::{HywayEngine, HywayItem, HywaySentence, HywayStep};

/// A hyway file as read.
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
    /// What its `## Page` says a player sees and does: what it defines is then the page's own.
    pub page: Option<HywayPage>,
    /// The sentences under its `## Board`, which draw the page's board.
    pub board: Vec<HywaySentence>,
    /// What its `## Pictures` says of each picture that has poses.
    pub pictures: Vec<HywayPicture>,
    /// What its `## Look` says of the page's styles.
    pub look: Option<HywayLook>,
    /// What draws the game's pictures themselves, in the file that does.
    pub artwork: Option<HywayArtwork>,
    /// What its `## Engine` says a host reads and does.
    pub engine: Option<HywayEngine>,
}
