import type { DivisionRules } from "./DivisionRules.js";

/**
 * Divide and conquer: solves a problem by way of its parts, and those by way of theirs. For parts
 * that have nothing to do with each other; where the same ones come up over and over,
 * `getMemoizedSolution` solves each only once.
 */
export const getDividedSolution = <Problem, Solution>(
  problem: Problem,
  rules: DivisionRules<Problem, Solution>,
): Solution => {
  const solutions = rules.getParts(problem).map((part) => getDividedSolution(part, rules));
  return rules.getSolution(problem, solutions);
};
