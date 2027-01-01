/// When all of the conditions hold, so does the conclusion.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct HornRule<F> {
    /// What has to hold.
    pub conditions: Vec<F>,
    /// What then holds.
    pub conclusion: F,
}
