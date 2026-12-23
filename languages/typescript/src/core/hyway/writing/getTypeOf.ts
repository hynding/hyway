import type { HywayExpression } from "../HywayExpression.js";
import { findReference } from "./findReference.js";
import type { HywayScope } from "./HywayScope.js";

/** The type of a name in scope; "" for anything else, whose type is not worked out yet. */
export function getTypeOf(scope: HywayScope, expression: HywayExpression): string {
  if (expression.kind !== "name") return "";
  return findReference(scope, expression.name)?.type ?? "";
}
