import { typeNames } from "../typeNames.js";

/**
 * The choice whose words fill a table read as `type`, a list of its rows. Throws a
 * RangeError for a type that is not a list of lists.
 */
export function getTableChoice(type: string): string {
  const row = typeNames.getItem(type);
  if (!typeNames.isList(type) || !typeNames.isList(row)) {
    throw new RangeError(
      `hyway cannot read a table as "${type}" yet, only as a list of lists of a choice`,
    );
  }
  return typeNames.getItem(row);
}
