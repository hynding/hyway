import type { Clause } from "./Clause.js";

/** What is left to make true once a statement holds: clauses without it, rid of its opposite. */
export const getOpenClauses = (clauses: readonly Clause[], literal: number): Clause[] =>
  clauses.flatMap((clause) => {
    if (clause.includes(literal)) return [];
    return [clause.includes(-literal) ? clause.filter((other) => other !== -literal) : clause];
  });
