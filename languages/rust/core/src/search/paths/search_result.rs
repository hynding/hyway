use super::FoundPath;

/// What a search of a graph found, and how it went about it.
#[derive(Clone, Debug, PartialEq)]
pub struct SearchResult {
    /// The way to a goal, or `None` when the search found none.
    pub path: Option<FoundPath>,
    /// The nodes the search looked at, in order, the goal last when it found one.
    pub visited: Vec<usize>,
}
