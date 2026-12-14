/// A stretch of equal neighbouring items in a line: where it starts and how many items it holds.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct EqualRun {
    pub start: usize,
    pub length: usize,
}
