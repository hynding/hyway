import { getBackwardChaining, getForwardChaining, type Knowledge, type Proof } from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { ShownRule } from "./ShownRule.ts";

interface RuleMethod extends LabMethod {
  readonly stepName: string;
  readonly note: string;
  /** The facts in the order the method comes to them; null when the goal cannot be shown. */
  readonly getShown: (knowledge: Knowledge<string>, goal: string) => readonly ShownRule[] | null;
}

/** The facts of a proof, each before the reasons for it, and each only once. */
const getProofFacts = (proof: Proof<string>): ShownRule[] => {
  const facts = new Map<string, ShownRule>();
  const visit = ({ fact, rule, reasons }: Proof<string>): void => {
    if (facts.has(fact)) return;
    facts.set(fact, { fact, rule });
    reasons.forEach(visit);
  };
  visit(proof);
  return [...facts.values()];
};

/** The ways to go through rules. */
export const RULE_METHODS: Readonly<Record<string, RuleMethod>> = {
  forward: {
    label: "Forward chaining",
    sources: ["reasoning/chaining/getForwardChaining"],
    stepName: "conclusion",
    note: "From what is known to all that follows: a rule whose conditions all hold gives its conclusion, which may complete another rule.",
    getShown: (knowledge) => getForwardChaining(knowledge),
  },
  backward: {
    label: "Backward chaining",
    sources: ["reasoning/chaining/getBackwardChaining"],
    stepName: "reason",
    note: "From one question back to what is known: to show it, show the conditions of a rule that gives it. What has nothing to do with it is never looked at.",
    getShown: (knowledge, goal) => {
      const proof = getBackwardChaining(goal, knowledge);
      return proof === null ? null : getProofFacts(proof);
    },
  },
};
