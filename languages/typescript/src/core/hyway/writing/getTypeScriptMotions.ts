import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywayDrawing } from "../HywayDrawing.js";
import type { HywayMotion } from "../HywayMotion.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

/** What the motions are written with, and the sentence they belong to. */
interface Context {
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
  readonly text: string;
}

const POINT = "grid point";

/** The place a motion goes to or comes from, which may be nothing where its condition says it is not. */
const getPlaceFields = (
  { scope, expressions, text }: Context,
  { word, place, condition }: HywayMotion,
): string[] => {
  if (place === null) return [];
  const type = getTypeOf(scope, place.value);
  if ((condition === null ? type : typeNames.getPresent(type)) !== POINT) {
    throw new RangeError(
      `hyway cannot have a picture ${word} ${place.name} what is no grid point: "${text}"`,
    );
  }
  return [`${place.name}: ${expressions.getValue(place.value, POINT)}`];
};

const getMotion = (context: Context, motion: HywayMotion): string => {
  const { expressions } = context;
  const { word, after, condition } = motion;
  const fields = [
    `kind: "${toCamelCase(word)}"`,
    ...getPlaceFields(context, motion),
    ...(after === null ? [] : [`after: ${expressions.getValue(after, "")}`]),
  ];
  const written = `{ ${fields.join(", ")} }`;
  return condition === null
    ? written
    : `(${expressions.getCondition(condition, "when")}) && ${written}`;
};

/**
 * What a drawn picture does by itself, as a field of its sprite; none for one that does nothing.
 * Throws a RangeError for a motion to or from what is no grid point.
 */
export function getTypeScriptMotions(
  context: Context,
  { motions }: Pick<HywayDrawing, "motions">,
): string[] {
  if (motions.length === 0) return [];
  return [`motions: [${motions.map((motion) => getMotion(context, motion)).join(", ")}]`];
}
