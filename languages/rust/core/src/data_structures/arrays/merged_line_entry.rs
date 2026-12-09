#[derive(Clone, Debug, PartialEq, Eq)]
pub struct MergedLineEntry<T> {
    pub value: T,
    /// Indices in the input line that produced this entry (two when merged).
    pub sources: Vec<usize>,
}
