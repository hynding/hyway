import { getAllSentences } from "../getAllSentences.js";
import { TypeScriptWriter } from "../TypeScriptWriter.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The sentences a board may hold, beside the blocks they stand in. */
const DRAWING_KINDS: ReadonlySet<string> = new Set(["let", "draw", "unknown"]);
/** What the engine has to show for a board to know its size. */
const SIZE = ["width", "height"];

/**
 * The function that gives a snapshot's scene, from the game's `## Board`. Throws a RangeError
 * for a sentence that does more than draw, and when the engine shows no `width` or `height`.
 */
export function getSceneLines({ board, engine, scope }: HywayPagePlan): string[] {
  const other = getAllSentences(board).find(({ kind }) => !DRAWING_KINDS.has(kind));
  if (other !== undefined) {
    throw new RangeError(`hyway cannot write "${other.text}" in a board, which only draws`);
  }
  const missing = SIZE.find((side) => !engine.shows.some(({ name }) => name === side));
  if (missing !== undefined) {
    throw new RangeError(`hyway cannot size the board: the engine does not show its ${missing}`);
  }
  return [
    "/** What the board shows of a snapshot, back to front. */",
    "function getScene(snapshot: Snapshot): BoardScene {",
    "  const sprites: BoardSprite[] = [];",
    ...new TypeScriptWriter(scope).writeSentences(),
    "  return { size: { width: snapshot.width, height: snapshot.height }, sprites };",
    "}",
  ];
}
