/// The word before a trailing condition.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayGuardWord {
    /// The condition has to hold.
    When,
    /// The condition must not hold.
    Unless,
}
