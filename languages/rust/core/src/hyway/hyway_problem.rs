/// What is wrong, or seldom meant, in a hyway file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayProblem {
    /// The file's path from the project's root.
    pub path: String,
    /// The 1-based line it is on, or `None` when nothing says which.
    pub line: Option<usize>,
    /// What there is to say about it.
    pub message: String,
}
