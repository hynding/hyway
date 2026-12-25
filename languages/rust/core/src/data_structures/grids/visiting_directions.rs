use std::collections::HashMap;

use super::GridPoint;
use crate::data_structures::graphs::{shortest_steps, StepGraph};
use crate::math::geometry::Direction;

/// The search keeps one bit per target, so its work can double with each.
const MAX_TARGETS: usize = 20;

/// Where one move from a stop ends, as the place of that stop, and the targets it passes, as bits.
struct Move {
    end: usize,
    targets: usize,
}

fn target_bits(targets: &[GridPoint], path: &[GridPoint]) -> usize {
    targets
        .iter()
        .enumerate()
        .filter(|(_, target)| path.contains(target))
        .fold(0, |bits, (place, _)| bits | (1 << place))
}

/// The moves from every point a run of moves can stop at, the start first; one per direction.
fn stops(
    start: GridPoint,
    targets: &[GridPoint],
    path: impl Fn(GridPoint, Direction) -> Vec<GridPoint>,
) -> Vec<[Move; Direction::ALL.len()]> {
    let mut places = HashMap::from([(start, 0)]);
    let mut points = vec![start];
    let mut stops = Vec::new();
    // Points found on the way are looked at in their turn.
    while let Some(&point) = points.get(stops.len()) {
        stops.push(Direction::ALL.map(|direction| {
            let passed = path(point, direction);
            let end = passed.last().copied().unwrap_or(point);
            let place = *places.entry(end).or_insert(points.len());
            if place == points.len() {
                points.push(end);
            }
            Move {
                end: place,
                targets: target_bits(targets, &passed),
            }
        }));
    }
    stops
}

/// The fewest directions to move in from `start` that pass every one of `targets`, or `None` when
/// they cannot all be passed; empty when the start is all there is to pass. `path` gives the points
/// passed when leaving a point in a direction, ending where the move stops, and is empty for a
/// move that leads nowhere. Of two equally short ways, the one whose directions come first in
/// `Direction::ALL` wins.
///
/// # Panics
/// With "targets must be at most 20" for more, since the work can double with each.
pub fn visiting_directions(
    start: GridPoint,
    targets: &[GridPoint],
    path: impl Fn(GridPoint, Direction) -> Vec<GridPoint>,
) -> Option<Vec<Direction>> {
    let count = targets.len();
    assert!(
        count <= MAX_TARGETS,
        "targets must be at most {MAX_TARGETS}"
    );
    let all = (1 << count) - 1;
    let passed = target_bits(targets, &[start]);
    if passed == all {
        return Some(Vec::new());
    }
    let stops = stops(start, targets, path);
    let reachable = stops
        .iter()
        .flatten()
        .fold(passed, |bits, step| bits | step.targets);
    if reachable != all {
        return None;
    }
    // A node is a stop and the targets passed on the way to it: `place << count | targets`.
    let way = shortest_steps(
        StepGraph {
            node_count: stops.len() << count,
            step_count: Direction::ALL.len(),
            start: passed,
        },
        |node, step| {
            let Move { end, targets } = &stops[node >> count][step];
            (end << count) | (node & all) | targets
        },
        |node| node & all == all,
    )?;
    Some(way.into_iter().map(|step| Direction::ALL[step]).collect())
}
