import { getRequiredItem } from "../data-structures/arrays/getRequiredItem.js";
import type { DivisionRules } from "./DivisionRules.js";

/** A problem whose parts are being solved, and how many of them are. */
interface OpenProblem<Problem, Key> {
  readonly problem: Problem;
  readonly key: Key;
  readonly parts: readonly Problem[];
  readonly partKeys: readonly Key[];
  solvedCount: number;
}

/**
 * Dynamic programming: solves a problem by way of its parts, as `getDividedSolution` does, and
 * remembers the solution of each, so that one that comes up again costs nothing. Problems are the
 * same when `getKey` tells the same of them. Parts may go as deep as memory does.
 */
export const getMemoizedSolution = <Problem, Solution>(
  problem: Problem,
  rules: DivisionRules<Problem, Solution>,
  getKey: (problem: Problem) => number | string,
): Solution => {
  type Key = number | string;
  const solutions = new Map<Key, Solution>();
  // From the problem itself down to the one at hand, each a part of the one before it.
  const path: OpenProblem<Problem, Key>[] = [];
  const openKeys = new Set<Key>();
  const open = (part: Problem, key: Key): void => {
    if (openKeys.has(key)) throw new RangeError("a problem must not be a part of itself");
    openKeys.add(key);
    const parts = rules.getParts(part);
    path.push({ problem: part, key, parts, partKeys: parts.map(getKey), solvedCount: 0 });
  };
  const close = (solved: OpenProblem<Problem, Key>): Solution => {
    const partSolutions = solved.partKeys.map((key) => solutions.get(key) as Solution);
    const solution = rules.getSolution(solved.problem, partSolutions);
    solutions.set(solved.key, solution);
    openKeys.delete(solved.key);
    path.pop();
    return solution;
  };

  open(problem, getKey(problem));
  for (;;) {
    const current = getRequiredItem(path, path.length - 1);
    const { parts, partKeys, solvedCount } = current;
    if (solvedCount === parts.length) {
      const solution = close(current);
      if (path.length === 0) return solution;
      continue;
    }
    const key = getRequiredItem(partKeys, solvedCount);
    if (solutions.has(key)) current.solvedCount += 1;
    else open(getRequiredItem(parts, solvedCount), key);
  }
};
