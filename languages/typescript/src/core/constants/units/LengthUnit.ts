import type { LENGTH_UNITS } from "./LENGTH_UNITS.js";

/** A length unit symbol, such as `"m"` or `"ft"`. */
export type LengthUnit = (typeof LENGTH_UNITS)[keyof typeof LENGTH_UNITS];
