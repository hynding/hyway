/// What a depth-first search asks about the nodes it comes to, each a closure that borrows them.
#[derive(Clone, Copy, Debug)]
pub struct DepthFirstRules<Steps, NextNode, IsGoal, Key> {
    /// The steps worth taking from a node, the most promising first.
    pub steps: Steps,
    /// Where a step from a node leads.
    pub next_node: NextNode,
    /// Whether a node ends the search.
    pub is_goal: IsGoal,
    /// What tells nodes apart: nodes of equal keys are looked at once.
    pub key: Key,
}
