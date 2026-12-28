import type { HywayEnginePlan } from "./HywayEnginePlan.js";
import type { HywayShown } from "./HywayShown.js";

/** The values an engine shows, or works out when asked, that cross as a flat array of numbers. */
export function getFlatShown({ shows, asked }: HywayEnginePlan): HywayShown[] {
  return [...shows, ...asked].filter((shown) => shown.kind === "flat");
}
