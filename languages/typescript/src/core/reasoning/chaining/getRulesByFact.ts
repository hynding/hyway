import type { HornRule } from "./HornRule.js";

/** The indices of the rules that each fact matters to, by the facts `getFacts` tells of a rule. */
export const getRulesByFact = <Fact>(
  rules: readonly HornRule<Fact>[],
  getFacts: (rule: HornRule<Fact>) => Iterable<Fact>,
): Map<Fact, number[]> => {
  const indices = new Map<Fact, number[]>();
  rules.forEach((rule, index) => {
    for (const fact of new Set(getFacts(rule))) {
      const known = indices.get(fact);
      if (known === undefined) indices.set(fact, [index]);
      else known.push(index);
    }
  });
  return indices;
};
