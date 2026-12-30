/// How many items of a list a condition has to hold for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayQuantity {
    /// One of them is enough.
    Any,
    /// All of them.
    Every,
}
