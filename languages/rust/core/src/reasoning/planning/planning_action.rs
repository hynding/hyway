/// Something that can be done when its conditions hold.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PlanningAction<F> {
    /// What has to hold for it.
    pub conditions: Vec<F>,
    /// What holds after it.
    pub additions: Vec<F>,
    /// What no longer holds after it.
    pub removals: Vec<F>,
}
