use super::{FoundPath, SearchResult, WeightedEdge};

/// How a search came to a node.
#[derive(Clone, Copy, Debug)]
pub(super) struct Arrival {
    pub node: usize,
    /// What the way there cost.
    pub cost: f64,
    /// How many edges the way there has.
    pub depth: usize,
    /// Where in the search's list the arrival it came from is; `None` at the start.
    pub previous: Option<usize>,
}

impl Arrival {
    pub(super) fn at_start(node: usize) -> Self {
        Self {
            node,
            cost: 0.0,
            depth: 0,
            previous: None,
        }
    }

    /// The arrival along `edge` from this one, which is at `place` in the search's list.
    pub(super) fn along(&self, edge: WeightedEdge, place: usize) -> Self {
        Self {
            node: edge.node,
            cost: self.cost + edge.cost,
            depth: self.depth + 1,
            previous: Some(place),
        }
    }
}

/// What a search that made these arrivals found: a way to the last one when that is a goal.
pub(super) fn search_result(arrivals: &[Arrival], is_goal: impl Fn(usize) -> bool) -> SearchResult {
    let path = arrivals
        .last()
        .filter(|last| is_goal(last.node))
        .map(|last| {
            let mut nodes = vec![last.node];
            let mut previous = last.previous;
            while let Some(place) = previous {
                nodes.push(arrivals[place].node);
                previous = arrivals[place].previous;
            }
            nodes.reverse();
            FoundPath {
                nodes,
                cost: last.cost,
            }
        });
    SearchResult {
        path,
        visited: arrivals.iter().map(|arrival| arrival.node).collect(),
    }
}
