import type { HywayEnginePlan } from "./HywayEnginePlan.js";
import type { HywayShown } from "./HywayShown.js";

/** The values that cross in a flat array of numbers: all a snapshot shows, and some an engine works out when asked. */
export function getFlatShown({ shows, asked }: HywayEnginePlan): HywayShown[] {
  return [...shows, ...asked.filter((shown) => shown.kind === "flat")];
}
