import type { Clause } from "./Clause.js";

/** The clause with each statement once and in order, or null when it always holds. */
export const getOrderedClause = (clause: Clause): Clause | null => {
  const literals = new Set(clause);
  if (clause.some((literal) => literals.has(-literal))) return null;
  return [...literals].sort((literal, other) => Math.abs(literal) - Math.abs(other));
};
