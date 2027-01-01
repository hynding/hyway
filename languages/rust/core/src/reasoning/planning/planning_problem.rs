use super::PlanningAction;

/// What holds at first, what is to hold, and what can be done.
#[derive(Clone, Debug)]
pub struct PlanningProblem<'a, F> {
    /// What holds at first.
    pub start: &'a [F],
    /// What is to hold.
    pub goal: &'a [F],
    /// What can be done.
    pub actions: &'a [PlanningAction<F>],
}
