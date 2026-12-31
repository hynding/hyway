/// The word before a trailing condition.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayGuardWord {
    /// The condition has to hold.
    When,
    /// The condition must not hold.
    Unless,
}

impl HywayGuardWord {
    /// The word that asks for the opposite.
    pub(crate) fn opposite(self) -> Self {
        match self {
            Self::When => Self::Unless,
            Self::Unless => Self::When,
        }
    }
}
