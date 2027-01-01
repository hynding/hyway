import type { Clause } from "./Clause.js";

/** Throws a RangeError unless every statement is a whole number other than 0. */
export const assertClauses = (clauses: readonly Clause[]): void => {
  if (
    !clauses.every((clause) =>
      clause.every((literal) => literal !== 0 && Number.isInteger(literal)),
    )
  ) {
    throw new RangeError("statements must be whole numbers other than 0");
  }
};
