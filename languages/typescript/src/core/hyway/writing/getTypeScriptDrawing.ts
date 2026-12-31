import type { HywayDrawing } from "../HywayDrawing.js";
import type { HywayExpression } from "../HywayExpression.js";
import { getTypeOf } from "./getTypeOf.js";
import { getTypeScriptMotions } from "./getTypeScriptMotions.js";
import { getTypeScriptPicture } from "./getTypeScriptPicture.js";
import { getTypeScriptPresses } from "./getTypeScriptPresses.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

/** A `draw` sentence as it is written, and whether it has a guard. */
interface Drawing extends HywayDrawing {
  readonly text: string;
  readonly guard: object | null;
}

/** What a drawing is written with. */
interface Context {
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
}

const POINT = "grid point";
const DIRECTION = "direction";
const DEGREES = "direction degrees";
/** A name that is an object's key as it is. */
const PLAIN_KEY = /^[a-z]+$/;

/** What a picture is turned by: a direction's degrees, or a number of degrees as it is. */
const getTurn = (scope: HywayScope, turn: HywayExpression, text: string): HywayExpression => {
  const type = getTypeOf(scope, turn);
  if (typeNames.isNumber(type)) return turn;
  if (type === DIRECTION) return { kind: "call", phrase: DEGREES, inputs: [turn], rules: [] };
  throw new RangeError(`hyway cannot turn a picture to what is no direction: "${text}"`);
};

/** What a sliding picture goes by from one scene to the next: a text, or a number of its own. */
const getId = (scope: HywayScope, id: HywayExpression, text: string): HywayExpression => {
  const type = getTypeOf(scope, id);
  if (type === typeNames.text || typeNames.isNumber(type)) return id;
  throw new RangeError(`hyway cannot tell sliding pictures apart by what is no number: "${text}"`);
};

/** Which part of the picture is at its place: the middle of a cell for one that is centred on it. */
const getStanceFields = ({ isCentred, isStanding, isBetween }: Drawing): string[] => [
  ...(isCentred ? [isBetween ? "isCentred: true" : "isInCell: true"] : []),
  ...(isStanding ? ["isStanding: true"] : []),
];

/** Where the picture is, how large it is and which way it faces. */
const getPlaceFields = ({ scope, expressions }: Context, drawing: Drawing): string[] => {
  const { at, wide, high, turn, scrolledBy, text, guard } = drawing;
  const type = getTypeOf(scope, at);
  if ((guard === null ? type : typeNames.getPresent(type)) !== POINT) {
    throw new RangeError(`hyway cannot draw at what is no grid point: "${text}"`);
  }
  const [width, height] = [wide, high].map((side) =>
    side === null ? null : expressions.getValue(side, ""),
  );
  const size = typeof height === "string" ? `{ width: ${width ?? "1"}, height: ${height} }` : width;
  return [
    `at: ${expressions.getValue(at, POINT)}`,
    ...(typeof size === "string" ? [`size: ${size}`] : []),
    ...getStanceFields(drawing),
    ...(turn === null ? [] : [`turn: ${expressions.getValue(getTurn(scope, turn, text), "")}`]),
    ...(scrolledBy === null ? [] : [`scrolledBy: ${expressions.getValue(scrolledBy, "")}`]),
  ];
};

/** How much the picture hides and what fills the blanks of its file, for one that says so. */
const getLookFields = ({ expressions }: Context, { faded, blanks }: Drawing): string[] => {
  const opacity = faded === null ? [] : [`opacity: ${expressions.getValue(faded, "")}`];
  if (blanks.length === 0) return opacity;
  const filled = blanks.map(({ name, value }) => {
    const key = PLAIN_KEY.test(name) ? name : `"${name}"`;
    return `${key}: ${expressions.getValue(value, "")}`;
  });
  return [...opacity, `blanks: { ${filled.join(", ")} }`];
};

/** How the picture moves and what draws the eye to it. */
const getMotionFields = ({ scope, expressions }: Context, drawing: Drawing): string[] => {
  const { id, shaking, glowing, text } = drawing;
  return [
    ...(id === null ? [] : [`id: ${expressions.getValue(getId(scope, id, text), "")}`]),
    ...(drawing.isPoppingIn ? ["isPoppingIn: true"] : []),
    ...(drawing.isDroppingIn ? ["isDroppingIn: true"] : []),
    ...(drawing.isFadingOut ? ["isFadingOut: true"] : []),
    ...(drawing.isOnce ? ["isOnce: true"] : []),
    ...(shaking === null ? [] : [`isShaking: ${expressions.getCondition(shaking, "when")}`]),
    ...(glowing === null ? [] : [`isGlowing: ${expressions.getCondition(glowing, "when")}`]),
  ];
};

/** What a screen reader calls the picture; none for one that is only looked at. */
const getNameFields = ({ expressions }: Context, { named }: Drawing): string[] =>
  named === null
    ? []
    : [`name: ${expressions.getValue({ kind: "text", parts: named }, typeNames.text)}`];

/**
 * A `draw` sentence as the statement that adds its picture to the `sprites` of a scene. Throws a
 * RangeError outside a game's board, for a place that is no grid point, or may be nothing where
 * nothing says it is not, for a turn that is neither a direction nor a number, for anything but a
 * number to tell the picture from others by, and for whatever `getTypeScriptPicture` throws one for.
 */
export function getTypeScriptDrawing(
  scope: HywayScope,
  expressions: TypeScriptExpressions,
  drawing: Drawing,
): string {
  if (!itemKinds.isBoard(scope.item.kind)) {
    throw new RangeError(
      `hyway cannot write "${drawing.text}" in "${scope.item.phrase}": only a board draws`,
    );
  }
  const context = { scope, expressions };
  const fields = [
    ...getTypeScriptPicture(context, drawing),
    ...getPlaceFields(context, drawing),
    ...getLookFields(context, drawing),
    ...getMotionFields(context, drawing),
    ...getTypeScriptMotions({ ...context, text: drawing.text }, drawing),
    ...getNameFields(context, drawing),
    ...getTypeScriptPresses(scope, drawing),
  ];
  return `sprites.push({ ${fields.join(", ")} });`;
}
