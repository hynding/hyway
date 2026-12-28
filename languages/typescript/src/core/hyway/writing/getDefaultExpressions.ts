import type { HywayExpression } from "../HywayExpression.js";
import type { HywayField } from "../HywayField.js";
import { getParsedExpression } from "../parsing/getParsedExpression.js";
import { typeNames } from "./typeNames.js";

const SEPARATOR = ", ";

/**
 * The value an option has unless a caller says otherwise: the items of a list, and one
 * expression for any other type. Throws a RangeError for an option with no default.
 */
export function getDefaultExpressions({ name, type, keys }: HywayField): HywayExpression[] {
  const value = keys.default;
  if (value === undefined) {
    throw new RangeError(`hyway cannot write the option "${name}": it has no default`);
  }
  const items = typeNames.isList(type) ? value.split(SEPARATOR) : [value];
  return items.map(getParsedExpression);
}
