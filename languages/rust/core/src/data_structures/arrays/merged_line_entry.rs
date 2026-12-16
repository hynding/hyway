/// One value of a merged line and the input indices it came from.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct MergedLineEntry<T> {
    /// The value after merging.
    pub value: T,
    /// Indices in the input line that produced this entry (two when merged).
    pub sources: Vec<usize>,
}
