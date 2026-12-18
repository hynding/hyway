import type { Direction } from "hyway/core";

export const MIN_BOARD_LENGTH = 4;
export const MAX_BOARD_LENGTH = 16;
export const MIN_GEMS = 1;
/** The solver tracks collected gems as bits, so its work doubles with each gem. */
export const MAX_GEMS = 12;

/** Random slides per gem when generating a level; gems go only where these slides passed. */
export const SLIDES_PER_GEM = 3;
/** Levels tried before giving up on options that leave too little room to slide. */
export const GENERATION_ATTEMPTS = 100;

/** The order the solver tries slides in, which breaks ties between equally short solutions. */
export const DIRECTIONS: readonly Direction[] = ["up", "down", "left", "right"];
