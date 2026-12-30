use super::PlaceholderSource;

/// How a step's code takes a placeholder.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlaceholderUse {
    /// A number or a text, taken as it is.
    Plain,
    /// A text the code reads into a value before it runs.
    Read,
    /// A text the code compares with a value written the same way.
    Compared,
}

/// One placeholder of a step: its name, its hyway type, where the step's lines fix that type, and
/// how the step's code takes it.
#[derive(Debug, Clone)]
pub struct Placeholder<'s> {
    pub name: &'s str,
    pub type_name: String,
    pub source: PlaceholderSource<'s>,
    pub taken: PlaceholderUse,
}
