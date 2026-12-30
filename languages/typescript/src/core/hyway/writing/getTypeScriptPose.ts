import type { HywayExpression } from "../HywayExpression.js";
import type { HywayPicture } from "../HywayPicture.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

/** What the name of a pose is written with. */
interface Context {
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
}

/** The pose a text names as it stands, or null for one that is worked out as the page runs. */
const findSaid = (pose: HywayExpression): string | null => {
  if (pose.kind !== "text") return null;
  const said = pose.parts.filter((part) => typeof part === "string");
  return said.length === pose.parts.length ? said.join("") : null;
};

/**
 * The name of a pose that each of the `pictures` may be in, as code. Throws a RangeError for what
 * is no text, and for a pose that a picture with others does not have, where the sentence says
 * which it is.
 */
export function getTypeScriptPose(
  { scope, expressions }: Context,
  pose: HywayExpression,
  pictures: readonly HywayPicture[],
): string {
  if (getTypeOf(scope, pose) !== typeNames.text) {
    throw new RangeError("hyway cannot pose a picture as what is no text");
  }
  const said = findSaid(pose);
  const without = pictures.find(
    ({ poses }) => poses.length > 0 && poses.every(({ name }) => name !== said),
  );
  if (said !== null && without !== undefined) {
    throw new RangeError(`hyway cannot find the pose "${said}" of "${without.name}"`);
  }
  return expressions.getValue(pose, typeNames.text);
}
