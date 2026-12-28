/// A move of items from the end of one list to the end of another, both by their places.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ListMove {
    /// The place of the list they leave.
    pub from: usize,
    /// The place of the list they join.
    pub to: usize,
    /// How many items move.
    pub count: usize,
}
