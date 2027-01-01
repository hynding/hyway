import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getRulesByFact } from "./getRulesByFact.js";
import type { Knowledge } from "./Knowledge.js";
import type { Proof } from "./Proof.js";

/** No goal that is being proved was asked for again. */
const NO_GOAL = Infinity;

/** Proves facts one for the sake of another, and remembers how each went. */
class Prover<Fact> {
  private readonly rulesByConclusion: Map<Fact, number[]>;
  private readonly settled = new Map<Fact, Proof<Fact> | null>();
  /** The goals being proved, each for the sake of the one before it, by their place. */
  private readonly places = new Map<Fact, number>();
  /** The first of them that was asked for again, for its own sake. */
  private firstAskedAgain = NO_GOAL;

  constructor(private readonly knowledge: Knowledge<Fact>) {
    const { facts, rules } = knowledge;
    this.rulesByConclusion = getRulesByFact(rules, ({ conclusion }) => [conclusion]);
    for (const fact of facts) this.settled.set(fact, { fact, rule: null, reasons: [] });
  }

  getProof(fact: Fact): Proof<Fact> | null {
    const known = this.settled.get(fact);
    if (known !== undefined) return known;
    const place = this.places.get(fact);
    if (place === undefined) return this.getNewProof(fact);
    this.firstAskedAgain = Math.min(this.firstAskedAgain, place);
    return null;
  }

  private getNewProof(fact: Fact): Proof<Fact> | null {
    const askedBefore = this.firstAskedAgain;
    const place = this.places.size;
    this.firstAskedAgain = NO_GOAL;
    this.places.set(fact, place);
    const proof = this.getFirstProof(fact);
    this.places.delete(fact);
    // One that failed for want of a goal before it may still hold once that goal does.
    if (proof !== null || this.firstAskedAgain >= place) {
      this.settled.set(fact, proof);
      this.firstAskedAgain = askedBefore;
    }
    this.firstAskedAgain = Math.min(askedBefore, this.firstAskedAgain);
    return proof;
  }

  private getFirstProof(fact: Fact): Proof<Fact> | null {
    for (const rule of this.rulesByConclusion.get(fact) ?? []) {
      const reasons = this.getReasons(getRequiredItem(this.knowledge.rules, rule).conditions);
      if (reasons !== null) return { fact, rule, reasons };
    }
    return null;
  }

  private getReasons(conditions: readonly Fact[]): Proof<Fact>[] | null {
    const reasons: Proof<Fact>[] = [];
    for (const condition of conditions) {
      const reason = this.getProof(condition);
      if (reason === null) return null;
      reasons.push(reason);
    }
    return reasons;
  }
}

/**
 * Why the goal holds, or null when it does not follow from what is known (backward chaining): goes
 * from the goal to the rules that give it, and on to their conditions, so it looks only at what the
 * goal depends on. Of several rules, the first that works is taken.
 */
export const getBackwardChaining = <Fact>(
  goal: Fact,
  knowledge: Knowledge<Fact>,
): Proof<Fact> | null => new Prover(knowledge).getProof(goal);
