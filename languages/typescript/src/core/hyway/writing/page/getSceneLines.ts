import type { HywayAction } from "../../HywayAction.js";
import type { HywaySentence } from "../../HywaySentence.js";
import { getAllSentences } from "../getAllSentences.js";
import { getTypeOf } from "../getTypeOf.js";
import { itemKinds } from "../itemKinds.js";
import { typeNames } from "../typeNames.js";
import { TypeScriptWriter } from "../TypeScriptWriter.js";
import { getActionStatement } from "./getActionStatement.js";
import { getBoardActions } from "./getBoardActions.js";
import { getPageHands } from "./getPageHands.js";
import { getSnapshotType } from "./getSnapshotType.js";
import { getGuardedStatement } from "./getGuardedStatement.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isReadingEvents } from "./isReadingEvents.js";

/** The sentences a board may hold, beside the blocks they stand in. */
const DRAWING_KINDS: ReadonlySet<string> = new Set(["let", "draw", "unknown"]);
/** The one motion that never ends. */
const ENDLESS = "breathing";
/** What a board's size is called. */
const SIZE = ["width", "height"];

const isMoving = (sentence: HywaySentence): boolean =>
  sentence.kind === "draw" &&
  (sentence.id !== null ||
    sentence.shaking !== null ||
    sentence.glowing !== null ||
    [sentence.isPoppingIn, sentence.isDroppingIn, sentence.isFadingOut].includes(true));

/** Whether a picture that is drawn once goes away by itself, and is only looked at meanwhile. */
const isPassing = (sentence: HywaySentence & { kind: "draw" }): boolean =>
  sentence.motions.some(({ word }) => word !== ENDLESS) &&
  sentence.pressed === null &&
  sentence.swiped === null &&
  !isMoving(sentence);

const refuseWrongOnce = (plan: HywayPagePlan, sentences: readonly HywaySentence[]): void => {
  for (const sentence of sentences) {
    if (sentence.kind !== "draw" || !sentence.isOnce) continue;
    if (!isReadingEvents(plan)) {
      throw new RangeError(
        `hyway cannot draw a picture once on a page that reads no events: "${sentence.text}"`,
      );
    }
    if (!isPassing(sentence)) {
      throw new RangeError(
        `hyway can draw a picture once only with a motion that ends, and nothing else that moves or presses it: "${sentence.text}"`,
      );
    }
  }
};

/** How many cells the board has each way, as the engine shows it or the page itself says. */
const getSize = ({ file, engine, scope, expressions }: HywayPagePlan): string => {
  const sides = SIZE.map((name) => {
    const isShown = engine.shows.some((shown) => shown.name === name);
    if (!isShown && !file.items.some(({ phrase }) => phrase === name)) {
      throw new RangeError(`hyway cannot size the board: the engine does not show its ${name}`);
    }
    const side = { kind: "name", name } as const;
    const type = getTypeOf(scope, side);
    const isNumber =
      typeNames.isNumber(type) || itemKinds.isConstant(scope.items.get(name)?.kind ?? "");
    if (!isNumber) throw new RangeError(`hyway cannot size the board: its ${name} is no number`);
    return `${name}: ${expressions.getValue(side, "")}`;
  });
  return `{ ${sides.join(", ")} }`;
};

const refuseWrongBoard = (plan: HywayPagePlan): void => {
  const { file, page } = plan;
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
  refuseWrongOnce(plan, sentences);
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

/** What the player's pointing at the board does, among what `getScene` returns. */
const getPointEntry = (plan: HywayPagePlan): string => {
  const { pointing } = plan.page;
  if (pointing === null) return "";
  return `, point: (at) => { ${getGuardedStatement(plan, pointing, { at: "vector" })} }`;
};

/**
 * The function that gives a snapshot's scene, from the game's `## Board`, below how long a slide
 * takes. Throws a RangeError for a sentence that does more than draw, for a picture that moves on
 * a page which does not say how long, for one drawn once that nothing takes away, and when neither
 * the engine shows nor the page defines the board's `width` or `height`.
 */
export function getSceneLines(plan: HywayPagePlan): string[] {
  refuseWrongBoard(plan);
  const { page } = plan;
  const hands = getPageHands(plan, getBoardActions(plan)).taken;
  const getPress = (action: HywayAction): string => getActionStatement(plan, action);
  const moment = isReadingEvents(plan) ? ", moment: snapshot.events" : "";
  const margin = page.margin === "" ? "" : `, margin: ${page.margin}`;
  return [
    ...getMovingLines(plan),
    "/** What the board shows of a snapshot, back to front. */",
    `function getScene(snapshot: ${getSnapshotType(plan)}${hands}): BoardScene {`,
    "  const sprites: BoardSprite[] = [];",
    ...new TypeScriptWriter({ ...plan.scope, getPress }).writeSentences(),
    `  return { size: ${getSize(plan)}${margin}, sprites${getSlideEntry(plan)}${moment}${getPointEntry(plan)} };`,
    "}",
  ];
}
