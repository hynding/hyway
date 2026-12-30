import type { HywayExpression } from "../HywayExpression.js";
import { getReadNames } from "./getReadNames.js";
import type { HywayScope } from "./HywayScope.js";

/** How Rust writes a type it takes as a borrow it changes, as it does a source of randomness. */
const CHANGED = "&mut ";

/** Whether the value draws from an input that each draw changes, so that it matters when it is made. */
export function isDrawing({ item, items }: HywayScope, value: HywayExpression): boolean {
  const read = new Set(getReadNames(value));
  return item.inputs.some(
    ({ name, type }) =>
      read.has(name) && items.get(type)?.wraps.rust?.writtenAs?.startsWith(CHANGED) === true,
  );
}
