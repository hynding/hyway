import type { HywaySources } from "./HywaySources.js";
import { getEngineTypesCode } from "./writing/engine/getEngineTypesCode.js";
import { getGame } from "./writing/getGame.js";

/**
 * What a game's renderers and its engines share, in TypeScript, from the game file's
 * `## Engine`: `Snapshot`, one value per line of `shows` in the game's own type, and
 * `Engine`, a `snapshot` method and one method per line of `does`. The engines
 * `getHywayEngineCode` writes implement it. The code is not laid out: Prettier does that.
 * Throws a RangeError for whatever `getHywayEngineCode` throws one for.
 */
export function getHywayEngineTypesCode(sources: HywaySources): string {
  return getEngineTypesCode(getGame(sources, "typescript"));
}
