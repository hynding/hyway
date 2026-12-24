import type { HywayGame } from "../HywayGame.js";
import type { HywayKeptName } from "./HywayKeptName.js";

const LANGUAGE = "rust";
const CHANGED = "&mut";

/**
 * How Rust's world keeps a name of the steps: the type it is stored as, and whether a step
 * borrows it to change it. A type Rust writes in other words where it is used (a trait,
 * `&mut impl Rng`) is stored as the export that made the value (`SeededRng`).
 */
export function getRustKeptType(
  game: HywayGame,
  kept: HywayKeptName,
  getTypeName: (phrase: string) => string,
): { readonly type: string; readonly isChanged: boolean } {
  const writtenAs = game.items.get(kept.type)?.wraps[LANGUAGE]?.writtenAs ?? null;
  const made = game.items.get(kept.phrase)?.wraps[LANGUAGE]?.name;
  if (writtenAs === null || made === undefined) {
    return { type: getTypeName(kept.type), isChanged: false };
  }
  return { type: made, isChanged: writtenAs.startsWith(CHANGED) };
}
