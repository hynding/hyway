import type { HywayExpression } from "../HywayExpression.js";
import { getFound } from "./getFound.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type Carried = Extract<HywayExpression, { kind: "carried" }>;

/**
 * The type of what one of the events of a list, itself of the type `list`, carries. Throws a
 * RangeError when the list's items are no events with such a word that carries such a field.
 */
export function getCarriedType(scope: HywayScope, list: string, { field, event }: Carried): string {
  const events = scope.items.get(typeNames.getItem(list));
  const word = getFound(
    events?.fields.find(({ name }) => name === event),
    `the event "${event}"`,
  );
  return getFound(
    word.fields.find(({ name }) => name === field),
    `the field "${field}" of the event "${event}"`,
  ).type;
}
