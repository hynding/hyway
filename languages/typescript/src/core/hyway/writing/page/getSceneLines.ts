import type { HywaySentence } from "../../HywaySentence.js";
import { getAllSentences } from "../getAllSentences.js";
import { TypeScriptWriter } from "../TypeScriptWriter.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The sentences a board may hold, beside the blocks they stand in. */
const DRAWING_KINDS: ReadonlySet<string> = new Set(["let", "draw", "unknown"]);
/** What the engine has to show for a board to know its size. */
const SIZE = ["width", "height"];

const isMoving = (sentence: HywaySentence): boolean =>
  sentence.kind === "draw" &&
  (sentence.id !== null || sentence.isPoppingIn || sentence.isFadingOut);

const refuseWrongBoard = ({ file, page, engine }: HywayPagePlan): void => {
  const sentences = getAllSentences(file.board);
  const other = sentences.find(({ kind }) => !DRAWING_KINDS.has(kind));
  if (other !== undefined) {
    throw new RangeError(`hyway cannot write "${other.text}" in a board, which only draws`);
  }
  const moving = page.moving === null ? sentences.find(isMoving) : undefined;
  if (moving !== undefined) {
    throw new RangeError(
      `hyway cannot move a picture on a page that does not say how long it takes with "moving": "${moving.text}"`,
    );
  }
  const missing = SIZE.find((side) => !engine.shows.some(({ name }) => name === side));
  if (missing !== undefined) {
    throw new RangeError(`hyway cannot size the board: the engine does not show its ${missing}`);
  }
};

/** The constant that says how long a picture moves; none for a page where none does. */
const getMovingLines = ({ page }: HywayPagePlan): string[] => {
  if (page.moving === null) return [];
  const { ms, isPerCell } = page.moving;
  const far = isPerCell ? "over one cell" : "to another cell, however far";
  return [
    `/** How long a picture takes to slide ${far}, in milliseconds. */`,
    `const SLIDE_MS = ${ms};`,
    "",
  ];
};

/** What says how long each slide takes, among what `getScene` returns. */
const getSlideEntry = ({ page, expressions }: HywayPagePlan): string => {
  if (page.moving === null) return "";
  const { isPerCell, condition } = page.moving;
  const slide = isPerCell ? "(cells) => cells * SLIDE_MS" : "() => SLIDE_MS";
  if (condition === null) return `, getSlideMs: ${slide}`;
  return `, getSlideMs: ${expressions.getCondition(condition, "when")} ? ${slide} : null`;
};

/**
 * The function that gives a snapshot's scene, from the game's `## Board`, below how long a slide
 * takes. Throws a RangeError for a sentence that does more than draw, for a picture that moves on
 * a page which does not say how long, and when the engine shows no `width` or `height`.
 */
export function getSceneLines(plan: HywayPagePlan): string[] {
  refuseWrongBoard(plan);
  return [
    ...getMovingLines(plan),
    "/** What the board shows of a snapshot, back to front. */",
    "function getScene(snapshot: Snapshot): BoardScene {",
    "  const sprites: BoardSprite[] = [];",
    ...new TypeScriptWriter(plan.scope).writeSentences(),
    `  return { size: { width: snapshot.width, height: snapshot.height }, sprites${getSlideEntry(plan)} };`,
    "}",
  ];
}
