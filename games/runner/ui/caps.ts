import type { Caps } from "./engine.ts";

const CAP_NAMES = ["maxSpeed", "maxWaveSize"] as const;

/** Reads whole-number caps from a query string; missing or invalid values are left out so the defaults apply. */
export function capsFromQuery(search: string): Caps {
  const params = new URLSearchParams(search);
  const caps: Caps = {};
  for (const name of CAP_NAMES) {
    const value = Number(params.get(name));
    if (Number.isInteger(value) && value > 0) caps[name] = value;
  }
  return caps;
}
