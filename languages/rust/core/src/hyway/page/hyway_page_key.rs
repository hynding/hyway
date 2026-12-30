use super::HywayPageAction;

/// A key of a page and what it does.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageKey {
    /// The key, or several that share a name (`arrows`).
    pub name: String,
    /// What it does and when.
    pub does: HywayPageAction,
}
