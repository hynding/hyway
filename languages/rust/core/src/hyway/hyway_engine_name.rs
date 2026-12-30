/// One thing a host reads from a game or does to it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayEngineName {
    /// What the host calls it by.
    pub name: String,
    /// What it stands for: a field or function for what is shown, a creation or a transition for
    /// what is done.
    pub source: String,
}
