import type { HywayExpression } from "../HywayExpression.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";

/** Whether the value is a name in scope, or a field of one, which costs nothing to write twice. */
export function isPath(scope: HywayScope, expression: HywayExpression): boolean {
  if (expression.kind === "name") return findReference(scope, expression.name) !== null;
  const [holder, ...others] = expression.kind === "call" ? expression.inputs : [];
  if (expression.kind !== "call" || holder === undefined || others.length > 0) return false;
  const isField = findFieldType(scope, getTypeOf(scope, holder), expression.phrase) !== null;
  return isField && isPath(scope, holder);
}
