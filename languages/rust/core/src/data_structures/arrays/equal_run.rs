/// A stretch of equal neighbouring items in a line: where it starts and how many items it holds.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct EqualRun {
    /// Index of the run's first item.
    pub start: usize,
    /// Number of items in the run.
    pub length: usize,
}
