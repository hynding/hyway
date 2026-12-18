//! Limits and tuning shared with the TypeScript game (`typescript/src/constants.ts`).

/// Size, hue and spots.
pub const FEATURE_COUNT: usize = 3;
/// Fewest rounds a game can have.
pub const MIN_ROUNDS: usize = 1;
/// Most rounds a game can have.
pub const MAX_ROUNDS: usize = 50;
/// Fewest critters in each pen at the start.
pub const MIN_PEN_SIZE: usize = 2;
/// Most critters in each pen at the start.
pub const MAX_PEN_SIZE: usize = 20;
/// Largest spread of a herd's critters around its look.
pub const MAX_SPREAD: f64 = 0.3;
/// A herd's look stays this far from the edges of every feature.
pub const HERD_MARGIN: f64 = 0.2;
/// Herds look at least this different (distance between their looks).
pub const MIN_HERD_DISTANCE: f64 = 0.45;
/// A stray looks at least this different from both herds.
pub const MIN_STRAY_DISTANCE: f64 = 0.35;
/// Draws allowed to find herds or a stray that look different enough before taking the last draw.
pub const MAX_DRAWS: usize = 50;
/// Chance that a critter of a herd comes from the right herd rather than the left.
pub const RIGHT_HERD_CHANCE: f64 = 0.5;
/// Trees in the shepherd's random forest.
pub const SHEPHERD_TREE_COUNT: usize = 25;
/// Trees in the shepherd's isolation forest.
pub const ISOLATION_TREE_COUNT: usize = 50;
/// The anomaly score at which the shepherd calls a critter a stray.
pub const STRAY_SCORE: f64 = 0.58;
