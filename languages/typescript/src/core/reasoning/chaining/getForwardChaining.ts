import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getRulesByFact } from "./getRulesByFact.js";
import type { Inference } from "./Inference.js";
import type { Knowledge } from "./Knowledge.js";

/**
 * Everything that follows from what is known, in the order it is found (forward chaining). Looks at
 * each condition of each rule once.
 */
export const getForwardChaining = <Fact>({ facts, rules }: Knowledge<Fact>): Inference<Fact>[] => {
  const rulesByCondition = getRulesByFact(rules, ({ conditions }) => conditions);
  const unmetCounts = rules.map(({ conditions }) => new Set(conditions).size);
  const inferences: Inference<Fact>[] = [];
  // A set hands out what is added to it while it is gone through, so it is the queue as well.
  const known = new Set(facts);
  const infer = (rule: number): void => {
    const { conclusion } = getRequiredItem(rules, rule);
    if (unmetCounts[rule] !== 0 || known.has(conclusion)) return;
    known.add(conclusion);
    inferences.push({ fact: conclusion, rule });
  };
  rules.forEach((_, rule) => {
    infer(rule);
  });
  for (const fact of known) {
    for (const rule of rulesByCondition.get(fact) ?? []) {
      unmetCounts[rule] = getRequiredItem(unmetCounts, rule) - 1;
      infer(rule);
    }
  }
  return inferences;
};
