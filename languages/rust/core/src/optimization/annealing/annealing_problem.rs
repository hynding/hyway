/// Something to make as cheap as possible by changing it a little at a time.
#[derive(Clone, Copy, Debug)]
pub struct AnnealingProblem<State, Neighbour, Cost> {
    /// The state to start from.
    pub start: State,
    /// A state close to the given one, picked at random.
    pub neighbour: Neighbour,
    /// What a state costs; lower is better.
    pub cost: Cost,
}
