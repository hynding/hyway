/** How a problem is solved by way of smaller ones. */
export interface DivisionRules<Problem, Solution> {
  /** The smaller problems to solve first; none for a problem that is solved at once. */
  readonly getParts: (problem: Problem) => readonly Problem[];
  /** The solution of a problem from those of its parts, in the same order. */
  readonly getSolution: (problem: Problem, partSolutions: readonly Solution[]) => Solution;
}
