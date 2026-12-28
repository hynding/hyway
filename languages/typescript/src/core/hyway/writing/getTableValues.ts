import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import { getParsedExpression } from "../parsing/getParsedExpression.js";
import { typeNames } from "./typeNames.js";

/**
 * The rows of a constant's table as new values of the type its list holds: the header names the
 * fields, and each cell says one. Throws a RangeError for a row of more or fewer cells.
 */
export function getTableValues({ phrase, provides, rows }: HywayItem): HywayExpression[] {
  const [header = [], ...values] = rows;
  return values.map((cells) => {
    if (cells.length !== header.length) {
      throw new RangeError(
        `hyway cannot write the row "${cells.join(" | ")}" of "${phrase}": it needs ${header.length} cells`,
      );
    }
    const pairs = cells.map((cell, index) => ({
      name: header[index] ?? "",
      value: getParsedExpression(cell),
    }));
    return { kind: "make", type: typeNames.getItem(provides ?? ""), pairs };
  });
}
