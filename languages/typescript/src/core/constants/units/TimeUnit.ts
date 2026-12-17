import type { TIME_UNITS } from "./TIME_UNITS.js";

/** A time unit symbol, such as `"ms"` or `"h"`. */
export type TimeUnit = (typeof TIME_UNITS)[keyof typeof TIME_UNITS];
