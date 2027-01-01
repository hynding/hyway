import { assertClauses } from "./assertClauses.js";
import type { Clause } from "./Clause.js";
import { getOpenClauses } from "./getOpenClauses.js";
import type { Satisfiability } from "./Satisfiability.js";
import type { SatisfiabilityStep } from "./SatisfiabilityStep.js";

/** A statement that can be taken to hold without a guess, or null. */
const getSureStep = (clauses: readonly Clause[]): SatisfiabilityStep | null => {
  for (const [literal, ...others] of clauses) {
    if (literal !== undefined && others.length === 0) return { literal, reason: "only" };
  }
  const literals = new Set(clauses.flat());
  for (const literal of literals) {
    if (!literals.has(-literal)) return { literal, reason: "pure" };
  }
  return null;
};

/** The statement in the most clauses, the first of equals. */
const getMostFrequentLiteral = (clauses: readonly Clause[]): number => {
  const counts = new Map<number, number>();
  for (const literal of clauses.flat()) counts.set(literal, (counts.get(literal) ?? 0) + 1);
  let most: [number, number] = [0, 0];
  for (const entry of counts) if (entry[1] > most[1]) most = entry;
  return most[0];
};

/** Makes all clauses true, or gives null; adds the steps it takes to `steps`. */
const getTrueLiterals = (
  clauses: readonly Clause[],
  steps: SatisfiabilityStep[],
): number[] | null => {
  const literals: number[] = [];
  let open = clauses;
  for (let step = getSureStep(open); step !== null; step = getSureStep(open)) {
    steps.push(step);
    literals.push(step.literal);
    open = getOpenClauses(open, step.literal);
    if (open.some(({ length }) => length === 0)) return null;
  }
  if (open.length === 0) return literals;
  const guess = getMostFrequentLiteral(open);
  for (const step of [
    { literal: guess, reason: "guess" },
    { literal: -guess, reason: "turn" },
  ] as const) {
    steps.push(step);
    const others = getTrueLiterals(getOpenClauses(open, step.literal), steps);
    if (others !== null) return [...literals, step.literal, ...others];
  }
  return null;
};

/**
 * Whether all clauses can hold together, and which statements then do (the DPLL algorithm): takes
 * what is sure first, then guesses, and turns back where a guess fails. A statement that does not
 * matter does not hold.
 */
export const getSatisfiability = (clauses: readonly Clause[]): Satisfiability => {
  assertClauses(clauses);
  const steps: SatisfiabilityStep[] = [];
  if (clauses.some(({ length }) => length === 0)) return { assignment: null, steps };
  const literals = getTrueLiterals(
    clauses.map((clause) => [...new Set(clause)]),
    steps,
  );
  if (literals === null) return { assignment: null, steps };
  const statementCount = clauses
    .flat()
    .reduce((highest, literal) => Math.max(highest, Math.abs(literal)), 0);
  const assignment = Array<boolean>(statementCount).fill(false);
  for (const literal of literals) if (literal > 0) assignment[literal - 1] = true;
  return { assignment, steps };
};
