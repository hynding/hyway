/// What to draw from: states, each as likely as its weight beside that of the others.
#[derive(Clone, Copy, Debug)]
pub struct MetropolisProblem<S, W, C> {
    /// Where the walk begins.
    pub start: S,
    /// The logarithm of a state's weight, `log_weight(&state)`; negative infinity for one that
    /// cannot be.
    pub log_weight: W,
    /// A state near another, `candidate(&state, rng)`, as likely from it as the other is from this
    /// one.
    pub candidate: C,
}
