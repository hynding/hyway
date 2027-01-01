/// One way an action may turn out.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct DecisionOutcome {
    /// How likely it is beside the action's other outcomes.
    pub probability: f64,
    /// The state it leads to.
    pub state: usize,
    /// What it is worth at once.
    pub reward: f64,
    /// Whether it ends the episode, so that no reward comes after it.
    pub is_done: bool,
}
