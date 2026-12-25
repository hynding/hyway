const DECIMAL_POINT = ".";
const MINUS = "-";

/** The type of a number as written: with a point a number, below zero an integer, else a count. */
export function getNumberType(text: string): "number" | "integer" | "count" {
  if (text.includes(DECIMAL_POINT)) return "number";
  return text.startsWith(MINUS) ? "integer" : "count";
}
