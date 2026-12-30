/// Which of two numbers `smaller of a and b` or `larger of a and b` picks.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayPick {
    /// The lesser one.
    Smaller,
    /// The greater one.
    Larger,
}
