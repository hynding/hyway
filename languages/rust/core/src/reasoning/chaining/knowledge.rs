use super::HornRule;

/// What is known to hold, and the rules for what follows.
#[derive(Clone, Debug)]
pub struct Knowledge<'a, F> {
    /// What holds.
    pub facts: &'a [F],
    /// What follows from what.
    pub rules: &'a [HornRule<F>],
}
