import type { HywayMap } from "../../maps/HywayMap.js";

/** What the bound Rust class calls a method: its phrase, or the name `map` gives a phrase Rust reserves. */
export function getBoundName(phrase: string, map: HywayMap): string {
  return map.reserved[phrase] ?? phrase.replaceAll(" ", "_");
}
