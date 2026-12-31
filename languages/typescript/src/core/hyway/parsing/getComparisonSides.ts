import { getCaptures } from "./getCaptures.js";

/** The words that compare two values, a longer one before one it starts with. */
type Comparator = "is not" | "is about" | "is" | "has" | "<=" | "<" | ">=" | ">";

const COMPARATORS: readonly Comparator[] = [
  "is not",
  "is about",
  "is",
  "<=",
  "<",
  ">=",
  ">",
  "has",
];

/** The two sides of `text` around the word that compares them, and that word; null when it has none. */
export function getComparisonSides(
  text: string,
): { readonly left: string; readonly right: string; readonly comparator: Comparator } | null {
  for (const comparator of COMPARATORS) {
    const [left = "", right = ""] =
      getCaptures(new RegExp(`^(.+?) ${comparator} (.+)$`), text) ?? [];
    if (left !== "") return { left, right, comparator };
  }
  return null;
}
