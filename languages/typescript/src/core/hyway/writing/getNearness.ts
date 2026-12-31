import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

/** Two numbers closer together than this are about the same. */
const NEARNESS = "0.001";

/**
 * The code of `left is about right`, whose sides are written already: `distance` is how far apart
 * the language says they are. Throws a RangeError when the left side is no number with fractions,
 * since only those are not told apart by `is`.
 */
export function getNearness(
  scope: HywayScope,
  left: HywayExpression,
  { distance, word }: { distance: string; word: NonNullable<HywaySentence["guard"]>["word"] },
): string {
  const type = getTypeOf(scope, left);
  if (type !== typeNames.number) {
    throw new RangeError(
      `hyway can say "is about" only of a number, and this is ${type === "" ? "not one" : type}`,
    );
  }
  return `${distance} ${word === "unless" ? ">=" : "<"} ${NEARNESS}`;
}
