use super::{a_star_search, GridRoute, SearchGraph, WeightedEdge};
use crate::data_structures::grids::{grid_points, stepped_point, GridPoint};
use crate::math::geometry::Direction;

/// The place of `point` among the grid's points, row by row, or `None` when it is outside.
fn node(route: &GridRoute, point: GridPoint) -> Option<usize> {
    let x = usize::try_from(point.x).ok()?;
    let y = usize::try_from(point.y).ok()?;
    (x < route.size.width && y < route.size.height).then_some(y * route.size.width + x)
}

fn required_node(route: &GridRoute, point: GridPoint) -> usize {
    node(route, point).unwrap_or_else(|| {
        panic!(
            "point {},{} is outside a grid of {}x{}",
            point.x, point.y, route.size.width, route.size.height
        )
    })
}

/// The cheapest way from one point of a grid to another, up, down, left and right, with both ends in
/// it; `None` when there is none. `step_cost` is what it costs to enter a point, 1 or more, or `None`
/// for a point that is closed. An A* search, whose estimate is the steps left if nothing were closed.
///
/// # Panics
/// When an end is outside the grid ("point 9,0 is outside a grid of 4x4") or entering a point costs
/// less than 1 ("a step cost must be at least 1").
pub fn grid_path(
    route: &GridRoute,
    step_cost: impl Fn(GridPoint) -> Option<f64>,
) -> Option<Vec<GridPoint>> {
    let points = grid_points(route.size);
    let goal = required_node(route, route.goal);
    let edge = |point: GridPoint, direction: Direction| {
        let next = stepped_point(point, direction);
        let node = node(route, next)?;
        let cost = step_cost(next)?;
        assert!(cost >= 1.0, "a step cost must be at least 1");
        Some(WeightedEdge { node, cost })
    };
    let graph = SearchGraph {
        node_count: points.len(),
        start: required_node(route, route.start),
        edges: |node: usize| {
            Direction::ALL
                .into_iter()
                .filter_map(|direction| edge(points[node], direction))
                .collect()
        },
        is_goal: |node| node == goal,
    };
    let steps_left = |node: usize| {
        let GridPoint { x, y } = points[node];
        f64::from(x.abs_diff(route.goal.x) + y.abs_diff(route.goal.y))
    };
    let path = a_star_search(&graph, steps_left).path?;
    Some(path.nodes.into_iter().map(|node| points[node]).collect())
}
