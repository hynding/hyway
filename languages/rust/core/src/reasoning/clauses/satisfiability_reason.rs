/// Why a statement is taken to hold.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SatisfiabilityReason {
    /// It is all that is left of a clause.
    Only,
    /// Its opposite is nowhere.
    Pure,
    /// It is a guess.
    Guess,
    /// Its opposite was a guess that failed.
    Turn,
}
