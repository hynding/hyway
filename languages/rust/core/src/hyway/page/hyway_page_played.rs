/// What the engine does for each item it gave back, one after another.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPagePlayed {
    /// What is done with an item.
    pub phrase: String,
    /// The milliseconds between two items, as written.
    pub ms: String,
}
