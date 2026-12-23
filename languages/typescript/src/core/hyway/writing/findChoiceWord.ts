import type { HywayExpression } from "../HywayExpression.js";
import type { HywayField } from "../HywayField.js";
import type { HywayScope } from "./HywayScope.js";

const CHOICE = "|";

/** The word of the choice called `type` that `expression` names, or null when it names none. */
export function findChoiceWord(
  scope: HywayScope,
  expression: HywayExpression,
  type: string,
): HywayField | null {
  const choice = scope.items.get(type);
  if (expression.kind !== "name" || choice?.kind !== CHOICE) return null;
  return choice.fields.find((word) => word.name === expression.name) ?? null;
}
