import type { MASS_UNITS } from "./MASS_UNITS.js";

/** A mass or weight unit symbol, such as `"kg"` or `"lb"`. */
export type MassUnit = (typeof MASS_UNITS)[keyof typeof MASS_UNITS];
