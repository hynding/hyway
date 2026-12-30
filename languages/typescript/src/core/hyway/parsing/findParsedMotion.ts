import type { HywayExpression } from "../HywayExpression.js";
import type { HywayMotion } from "../HywayMotion.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";

const WHEN = /^(.+?) when (.+)$/;
const AFTER = /^(.+?) after (.+) ms$/;
const TOWARDS = /^(sliding|nudging) to (.+)$/;
const FALLING = /^(falling) from (.+)$/;
const ALONE = /^(?:bursting|blowing up|freezing|floating up|rippling|fading in|breathing)$/;

const findExpression = (text: string): HywayExpression | null =>
  text === "" ? null : getParsedExpression(text);

const findMoved = (text: string): Pick<HywayMotion, "word" | "place"> | null => {
  if (ALONE.test(text)) return { word: text, place: null };
  const [towards, target = ""] = getCaptures(TOWARDS, text) ?? [];
  if (towards !== undefined) {
    return { word: towards, place: { name: "to", value: getParsedExpression(target) } };
  }
  const [falling, source = ""] = getCaptures(FALLING, text) ?? [];
  if (falling === undefined) return null;
  return { word: falling, place: { name: "from", value: getParsedExpression(source) } };
};

/**
 * Reads what a picture does by itself, such as `sliding to <grid point>` or `bursting`, which may
 * go on with `after <number> ms` and `when <condition>`; null for any other text.
 */
export function findParsedMotion(text: string): HywayMotion | null {
  const [done = text, condition = ""] = getCaptures(WHEN, text) ?? [];
  const [moved = done, after = ""] = getCaptures(AFTER, done) ?? [];
  const motion = findMoved(moved);
  if (motion === null) return null;
  return { ...motion, after: findExpression(after), condition: findExpression(condition) };
}
