import { type Clause, getRefutation, getRequiredItem, getSatisfiability } from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import { MAX_PROOF_COLOURS, PROOF_REGION_COUNT, REGIONS } from "./constants.ts";
import { getColourClauses } from "./getColourClauses.ts";
import { getLiteralText } from "./getLiteralText.ts";
import { getMapMarks } from "./getMapMarks.ts";
import { getTrail } from "./getTrail.ts";

interface ColourMethod extends LabMethod {
  readonly getRun: (colourCount: number) => LabRun;
}

const REASONS = {
  only: "nothing else is left",
  pure: "nothing speaks against it",
  guess: "a guess",
  turn: "the guess failed",
} as const;

const getClauseText = (clause: Clause, colourCount: number): string =>
  clause.length === 0
    ? "nothing is left"
    : clause.map((literal) => getLiteralText(literal, colourCount)).join(" or ");

const getSearchRun = (colourCount: number): LabRun => {
  const clauses = getColourClauses(REGIONS.length, colourCount);
  const { assignment, steps } = getSatisfiability(clauses);
  const guessCount = steps.filter(({ reason }) => reason === "guess").length;
  return {
    stepName: "statement",
    lastStep: steps.length,
    getFrame: (step) => {
      const soFar = steps.slice(0, step);
      const outcome = assignment === null ? "There is no such colouring." : "The map is coloured.";
      return {
        note: `DPLL takes statements to hold one by one: first those that must, and a guess only when there are none. ${step === steps.length ? outcome : ""}`,
        marks: getMapMarks(getTrail(soFar), colourCount, REGIONS.length),
        facts: [
          ["Clauses", clauses.length.toString()],
          ["Guesses", guessCount.toString()],
          ["Can it be done", assignment === null ? "no" : "yes"],
        ],
        table: {
          caption: "What is taken to hold, the latest first",
          head: ["Statement", "Why"],
          rows: soFar
            .map(({ literal, reason }) => [getLiteralText(literal, colourCount), REASONS[reason]])
            .reverse(),
        },
      };
    },
  };
};

const getProofRun = (wantedCount: number): LabRun => {
  const colourCount = Math.min(wantedCount, MAX_PROOF_COLOURS);
  const clauses = getColourClauses(PROOF_REGION_COUNT, colourCount);
  const steps = getRefutation(clauses) ?? [];
  const all = [...clauses, ...steps.map(({ clause }) => clause)];
  const getText = (index: number): string =>
    getClauseText(getRequiredItem(all, index), colourCount);
  return {
    stepName: "conclusion",
    lastStep: steps.length,
    getFrame: (step) => ({
      note: `Resolution shows that ${colourCount === 1 ? "one colour is" : "two colours are"} not enough for three states that all share borders: two clauses that disagree on one statement give a third without it, until nothing is left that could hold.`,
      marks: getMapMarks(new Set(), colourCount, PROOF_REGION_COUNT),
      facts: [
        ["Clauses given", clauses.length.toString()],
        ["Conclusions", step.toString()],
      ],
      table: {
        caption: "The proof, its end first",
        head: ["Conclusion", "From", "and"],
        rows: steps
          .slice(0, step)
          .map(({ clause, parents: [first, second] }) => [
            getClauseText(clause, colourCount),
            getText(first),
            getText(second),
          ])
          .reverse(),
      },
    }),
  };
};

/** The ways to settle whether a map can be coloured. */
export const COLOUR_METHODS: Readonly<Record<string, ColourMethod>> = {
  search: {
    label: "Look for a colouring (DPLL)",
    sources: ["reasoning/clauses/getSatisfiability"],
    getRun: getSearchRun,
  },
  proof: {
    label: "Prove there is none (resolution)",
    sources: ["reasoning/clauses/getRefutation"],
    getRun: getProofRun,
  },
};
