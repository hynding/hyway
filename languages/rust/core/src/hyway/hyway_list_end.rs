/// One end of a list.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayListEnd {
    /// Where the list begins.
    First,
    /// Where the list ends.
    Last,
}
