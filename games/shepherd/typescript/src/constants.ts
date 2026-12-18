/** Size, hue and spots. */
export const FEATURE_COUNT = 3;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 50;
export const MIN_PEN_SIZE = 2;
export const MAX_PEN_SIZE = 20;
export const MAX_SPREAD = 0.3;
/** A herd's look stays this far from the edges of every feature. */
export const HERD_MARGIN = 0.2;
/** Herds look at least this different (distance between their looks). */
export const MIN_HERD_DISTANCE = 0.45;
/** A stray looks at least this different from both herds. */
export const MIN_STRAY_DISTANCE = 0.35;
/** Draws allowed to find herds or a stray that look different enough before taking the last draw. */
export const MAX_DRAWS = 50;
/** Chance that a critter of a herd comes from the right herd rather than the left. */
export const RIGHT_HERD_CHANCE = 0.5;
/** Trees in the shepherd's random forest. */
export const SHEPHERD_TREE_COUNT = 25;
/** Trees in the shepherd's isolation forest. */
export const ISOLATION_TREE_COUNT = 50;
/** The anomaly score at which the shepherd calls a critter a stray. */
export const STRAY_SCORE = 0.58;
