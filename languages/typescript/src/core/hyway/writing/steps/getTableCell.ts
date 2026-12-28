import type { HywayScope } from "../HywayScope.js";
import { typeNames } from "../typeNames.js";
import { isGameShape } from "./isGameShape.js";

/**
 * What fills a table read as `type`: for a list of its rows, a choice, by its words, or
 * *count*, by its digits; for a list of one of the game's shapes, the shape, by a row under
 * the names of its fields. Throws a RangeError for any other type.
 */
export function getTableCell({ items }: HywayScope, type: string): string {
  const row = typeNames.getItem(type);
  if (typeNames.isList(type) && typeNames.isList(row)) return typeNames.getItem(row);
  if (typeNames.isList(type) && isGameShape(items.get(row))) return row;
  throw new RangeError(
    `hyway cannot read a table as "${type}" yet, only as a list of lists of a choice or of counts, or as a list of a shape`,
  );
}
