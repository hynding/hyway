import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getPictureUrl } from "./getPictureUrl.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

type Drawing = Extract<HywaySentence, { kind: "draw" }>;

/** Stands for a number in a picture's name while the name is made a file's. */
const HELD = "000";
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

/** Where the picture is loaded from, with the numbers in its name in place: `tile-${tile.value}.svg`. */
const getUrl = (
  scope: HywayScope,
  expressions: TypeScriptExpressions,
  { picture, text }: Drawing,
): string => {
  const names = picture.filter((part) => typeof part === "string");
  if (names.length === picture.length) return `"${getPictureUrl(names.join(""))}"`;
  const numbers = picture.filter((part) => typeof part !== "string");
  if (numbers.some((number) => !typeNames.isNumber(getTypeOf(scope, number)))) {
    throw new RangeError(`hyway cannot name a picture by what is no number: "${text}"`);
  }
  // Each number is a word of the name until the name is a file's.
  const name = picture.map((part) => (typeof part === "string" ? part : HELD)).join("");
  const values = numbers.map((number) => `\${${expressions.getValue(number, "")}}`);
  const url = values.reduce(
    (written, value) => written.replace(HELD, () => value),
    getPictureUrl(name),
  );
  return `\`${url}\``;
};

/** What a sliding picture goes by from one scene to the next: a text, or a number of its own. */
const getId = (scope: HywayScope, id: HywayExpression, text: string): HywayExpression => {
  const type = getTypeOf(scope, id);
  if (type === typeNames.text || typeNames.isNumber(type)) return id;
  throw new RangeError(`hyway cannot tell sliding pictures apart by what is no number: "${text}"`);
};

/**
 * A `draw` sentence as the statement that adds its picture to the `sprites` of a scene. Throws a
 * RangeError outside a game's board, for a place that is no grid point, or may be nothing where
 * nothing says it is not, for a turn that is neither a direction nor a number, and for anything
 * but a number in the picture's name or to tell it from others by.
 */
export function getTypeScriptDrawing(
  scope: HywayScope,
  expressions: TypeScriptExpressions,
  sentence: Drawing,
): string {
  const { at, turn, id, text, guard } = sentence;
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
  const fields = [
    `url: ${getUrl(scope, expressions, sentence)}`,
    `at: ${expressions.getValue(at, POINT)}`,
    ...(turn === null ? [] : [`turn: ${expressions.getValue(getTurn(scope, turn, text), "")}`]),
    ...(id === null ? [] : [`id: ${expressions.getValue(getId(scope, id, text), "")}`]),
    ...(sentence.isPoppingIn ? ["isPoppingIn: true"] : []),
    ...(sentence.isFadingOut ? ["isFadingOut: true"] : []),
  ];
  return `sprites.push({ ${fields.join(", ")} });`;
}
