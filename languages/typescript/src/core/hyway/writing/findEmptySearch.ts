import type { HywayExpression } from "../HywayExpression.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

const EMPTY = "empty";

/**
 * The search that finds something where `(those ... where ...) is empty` does not hold, so that
 * the list is not made only to be counted; null for any other comparison.
 */
export function findEmptySearch({ left, right }: Of<"is">): Of<"search"> | null {
  const isAsked = right.kind === "name" && right.name === EMPTY;
  return isAsked && left.kind === "those" ? { ...left, kind: "search", quantity: "any" } : null;
}
