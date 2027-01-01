import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { PriorityQueue } from "../../data-structures/queues/PriorityQueue.js";
import { assertClauses } from "./assertClauses.js";
import type { Clause } from "./Clause.js";
import { getOrderedClause } from "./getOrderedClause.js";
import type { RefutationStep } from "./RefutationStep.js";

/** Whether `clause` says all that `other` does, and maybe more. */
const isStronger = (clause: Clause, other: Clause): boolean =>
  clause.length <= other.length && clause.every((literal) => other.includes(literal));

/** What follows from two clauses that disagree about one statement alone, or null. */
const getResolvent = (clause: Clause, other: Clause): Clause | null => {
  const disputed = clause.filter((literal) => other.includes(-literal));
  const [literal] = disputed;
  // Where they disagree about more, what follows always holds.
  if (literal === undefined || disputed.length > 1) return null;
  const rest = other.filter((candidate) => candidate !== -literal);
  return getOrderedClause([...clause.filter((candidate) => candidate !== literal), ...rest]);
};

/** The steps that lead to the last one, which is the only one that matters. */
const getNeededSteps = (steps: readonly RefutationStep[], givenCount: number): RefutationStep[] => {
  const needed = new Set([steps.length - 1]);
  for (let index = steps.length - 1; index >= 0; index--) {
    if (!needed.has(index)) continue;
    for (const parent of getRequiredItem(steps, index).parents) needed.add(parent - givenCount);
  }
  const places = [...needed].filter((index) => index >= 0).sort((index, other) => index - other);
  const newPlaces = new Map(places.map((index, place) => [index + givenCount, place + givenCount]));
  const getNewPlace = (parent: number): number => newPlaces.get(parent) ?? parent;
  return places.map((index) => {
    const { clause, parents } = getRequiredItem(steps, index);
    return { clause, parents: [getNewPlace(parents[0]), getNewPlace(parents[1])] };
  });
};

/**
 * Proof that the clauses cannot all hold: steps of two clauses each that end in one with no statement
 * left, or null when they can (resolution). To prove that something follows from clauses, refute them
 * together with its opposite. The shortest clauses are tried first.
 */
export const getRefutation = (clauses: readonly Clause[]): RefutationStep[] | null => {
  assertClauses(clauses);
  if (clauses.some(({ length }) => length === 0)) return [];
  const known = clauses.map(getOrderedClause);
  const steps: RefutationStep[] = [];
  const seen = new Set<string>();
  const waiting = new PriorityQueue<number>();
  const wait = (clause: Clause, index: number): void => {
    seen.add(clause.join());
    waiting.add(index, clause.length);
  };
  known.forEach((clause, index) => {
    if (clause !== null && !seen.has(clause.join())) wait(clause, index);
  });
  let used: [Clause, number][] = [];
  for (let index = waiting.takeFirst(); index !== null; index = waiting.takeFirst()) {
    const clause = known[index];
    if (!clause || used.some(([other]) => isStronger(other, clause))) continue;
    used = used.filter(([other]) => !isStronger(clause, other));
    for (const [other, otherIndex] of used) {
      const resolvent = getResolvent(other, clause);
      if (resolvent === null || seen.has(resolvent.join())) continue;
      steps.push({ clause: resolvent, parents: [otherIndex, index] });
      if (resolvent.length === 0) return getNeededSteps(steps, clauses.length);
      wait(resolvent, known.length);
      known.push(resolvent);
    }
    used.push([clause, index]);
  }
  return null;
};
