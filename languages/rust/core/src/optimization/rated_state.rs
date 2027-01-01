/// A state an optimization came to, and what it costs.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RatedState<State> {
    /// The state itself.
    pub state: State,
    /// Lower is better.
    pub cost: f64,
}
