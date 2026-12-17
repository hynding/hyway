import type { LengthUnit } from "./LengthUnit.js";

/** How many meters one of each length unit is. */
export const METERS_PER_LENGTH_UNIT: Readonly<Record<LengthUnit, number>> = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mm: 0.001,
  μm: 1e-6,
  nm: 1e-9,
  mi: 1609.34,
  yd: 0.9144,
  ft: 0.3048,
  in: 0.0254,
  nmi: 1852,
};
