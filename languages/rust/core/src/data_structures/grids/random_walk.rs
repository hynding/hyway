use std::collections::HashSet;

use super::{GridPoint, WalkPlan};
use crate::data_structures::arrays::random_item;
use crate::math::geometry::Direction;
use crate::math::random::Rng;

/// The points a random walk passes, each once and without its start, in the order it first reaches
/// them. `path` gives the points passed when leaving a point in a direction, ending where the walk
/// stops; each step takes one of the paths that lead somewhere, one random number per step, and
/// the walk ends early where none does.
pub fn random_walk(
    plan: WalkPlan,
    path: impl Fn(GridPoint, Direction) -> Vec<GridPoint>,
    rng: &mut impl Rng,
) -> Vec<GridPoint> {
    let mut passed = HashSet::from([plan.start]);
    let mut walked = Vec::new();
    let mut current = plan.start;
    for _ in 0..plan.step_count {
        let paths: Vec<_> = Direction::ALL
            .into_iter()
            .map(|direction| path(current, direction))
            .filter(|points| !points.is_empty())
            .collect();
        let Some(taken) = random_item(&paths, rng) else {
            break;
        };
        walked.extend(taken.iter().filter(|&&point| passed.insert(point)));
        current = taken[taken.len() - 1];
    }
    walked
}
