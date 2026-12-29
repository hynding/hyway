import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getPictureUrl } from "./getPictureUrl.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

const POINT = "grid point";
const DIRECTION = "direction";
const DEGREES = "direction degrees";

/** What a picture is turned by: a direction's degrees, or a number of degrees as it is. */
const getTurn = (scope: HywayScope, turn: HywayExpression, text: string): HywayExpression => {
  const type = getTypeOf(scope, turn);
  if (typeNames.isNumber(type)) return turn;
  if (type === DIRECTION) return { kind: "call", phrase: DEGREES, inputs: [turn], rules: [] };
  throw new RangeError(`hyway cannot turn a picture to what is no direction: "${text}"`);
};

/**
 * A `draw` sentence as the statement that adds its picture to the `sprites` of a scene. Throws a
 * RangeError outside a game's board, for a place that is no grid point, or may be nothing where
 * nothing says it is not, and for a turn that is neither a direction nor a number.
 */
export function getTypeScriptDrawing(
  scope: HywayScope,
  expressions: TypeScriptExpressions,
  sentence: Extract<HywaySentence, { kind: "draw" }>,
): string {
  const { picture, at, turn, text, guard } = sentence;
  if (!itemKinds.isBoard(scope.item.kind)) {
    throw new RangeError(
      `hyway cannot write "${text}" in "${scope.item.phrase}": only a board draws`,
    );
  }
  const type = getTypeOf(scope, at);
  const placed = guard === null ? type : typeNames.getPresent(type);
  if (placed !== POINT) {
    throw new RangeError(`hyway cannot draw at what is no grid point: "${text}"`);
  }
  const turned =
    turn === null ? "" : `, turn: ${expressions.getValue(getTurn(scope, turn, text), "")}`;
  return `sprites.push({ url: "${getPictureUrl(picture)}", at: ${expressions.getValue(at, POINT)}${turned} });`;
}
