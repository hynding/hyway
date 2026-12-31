import type { HywayDrawing } from "../HywayDrawing.js";
import { findParsedMotion } from "./findParsedMotion.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedAction } from "./getParsedAction.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedPairs } from "./getParsedPairs.js";
import { getTextParts } from "./getTextParts.js";

type Ending = Partial<HywayDrawing>;

/** The ending of a picture that slides and goes by its own name. */
const SLIDING = "sliding";

/** The other endings that are no more than their words. */
const PLAIN: ReadonlyMap<string, Ending> = new Map<string, Ending>([
  ["centred", { isCentred: true }],
  ["standing", { isStanding: true }],
  ["popping in", { isPoppingIn: true }],
  ["dropping in", { isDroppingIn: true }],
  ["fading out", { isFadingOut: true }],
  ["once", { isOnce: true }],
]);

/** The endings that begin with these words, and what the rest of each says. */
const SAYING: readonly (readonly [start: RegExp, read: (rest: string, more: string) => Ending])[] =
  [
    [
      /^posed: +(.+), for (.+)$/,
      (pose, ticks) => ({
        posed: { pose: getParsedExpression(pose), ticks: getParsedExpression(ticks) },
      }),
    ],
    [/^scrolling by (.+)$/, (rest) => ({ scrolledBy: getParsedExpression(rest) })],
    [/^turned to (.+)$/, (rest) => ({ turn: getParsedExpression(rest) })],
    [/^sliding as (.+)$/, (rest) => ({ id: getParsedExpression(rest) })],
    [/^with (.+)$/, (rest) => ({ blanks: getParsedPairs(rest) })],
    [/^faded to (.+)$/, (rest) => ({ faded: getParsedExpression(rest) })],
    [/^pressed: +(.+)$/, (rest) => ({ pressed: getParsedAction(rest) })],
    [/^swiped: +(.+)$/, (rest) => ({ swiped: getParsedAction(rest) })],
    [/^named: +(.+)$/, (rest) => ({ named: getTextParts(rest, getParsedExpression) })],
    [/^shaking when (.+)$/, (rest) => ({ shaking: getParsedExpression(rest) })],
    [/^glowing when (.+)$/, (rest) => ({ glowing: getParsedExpression(rest) })],
  ];

/**
 * What one ending says of a `draw` sentence, such as `centred` or `pressed: select queue with
 * place`, and a motion beside those of `drawing`; null when `text` is none.
 */
export function findDrawingEnding(text: string, { picture, motions }: HywayDrawing): Ending | null {
  if (text === SLIDING) return { id: { kind: "text", parts: picture } };
  const plain = PLAIN.get(text);
  if (plain !== undefined) return plain;
  const motion = findParsedMotion(text);
  if (motion !== null) return { motions: [...motions, motion] };
  for (const [start, read] of SAYING) {
    const [rest, more = ""] = getCaptures(start, text) ?? [];
    if (rest !== undefined) return read(rest, more);
  }
  return null;
}
