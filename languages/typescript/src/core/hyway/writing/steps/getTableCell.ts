import { typeNames } from "../typeNames.js";

/**
 * What fills a table read as `type`, a list of its rows: a choice, by its words, or *count*,
 * by its digits. Throws a RangeError for a type that is not a list of lists.
 */
export function getTableCell(type: string): string {
  const row = typeNames.getItem(type);
  if (!typeNames.isList(type) || !typeNames.isList(row)) {
    throw new RangeError(
      `hyway cannot read a table as "${type}" yet, only as a list of lists of a choice or of counts`,
    );
  }
  return typeNames.getItem(row);
}
