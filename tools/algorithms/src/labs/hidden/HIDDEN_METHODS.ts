import {
  getBaumWelch,
  getLikeliestStates,
  getRequiredItem,
  getStateProbabilities,
  type HiddenMarkovModel,
} from "hyway/core";
import { getReadableShare } from "../../lab/getReadableShare.ts";
import type { LabMethod } from "../../lab/LabMethod.ts";
import { FIRST_MODEL, LEARNING_ROUNDS, ROLL_COUNT, SIDES, TRUE_MODEL } from "./constants.ts";

/** What a method tells of the rolls it has seen. */
interface ToldDice {
  readonly told: readonly number[];
  readonly chances: readonly number[];
  readonly findings: readonly (readonly [name: string, value: string])[];
}

interface HiddenMethod extends LabMethod {
  readonly stepName: string;
  readonly lastStep: number;
  readonly note: string;
  /** How many of the rolls are seen at a step. */
  readonly getSeenCount: (step: number) => number;
  /** `lesson` is a long row of other rolls to learn from. */
  readonly getTold: (rolls: readonly number[], lesson: readonly number[], step: number) => ToldDice;
}

/** How likely the loaded die is at each roll. */
const getChances = (model: HiddenMarkovModel, rolls: readonly number[]): number[] =>
  (getStateProbabilities(model, rolls)?.probabilities ?? []).map((row) => getRequiredItem(row, 1));

const getTold = (model: HiddenMarkovModel, rolls: readonly number[]): readonly number[] =>
  getLikeliestStates(model, rolls) ?? [];

/** The methods that tell which die was rolled. */
export const HIDDEN_METHODS: Readonly<Record<string, HiddenMethod>> = {
  viterbi: {
    label: "Viterbi",
    sources: ["inference/hidden-markov-models/getLikeliestStates"],
    stepName: "roll",
    lastStep: ROLL_COUNT,
    note: "The likeliest story as a whole: the one row of dice that explains the rolls best. A new roll can change what it says of earlier ones.",
    getSeenCount: (step) => step,
    getTold: (rolls) => ({ told: getTold(TRUE_MODEL, rolls), chances: [], findings: [] }),
  },
  "forward-backward": {
    label: "Forward–backward",
    sources: ["inference/hidden-markov-models/getStateProbabilities"],
    stepName: "roll",
    lastStep: ROLL_COUNT,
    note: "How likely the loaded die is at each roll by itself, from the rolls before it and after it.",
    getSeenCount: (step) => step,
    getTold: (rolls) => {
      const chances = getChances(TRUE_MODEL, rolls);
      return { told: chances.map((chance) => (chance > 1 / 2 ? 1 : 0)), chances, findings: [] };
    },
  },
  "baum-welch": {
    label: "Baum–Welch",
    sources: ["inference/hidden-markov-models/getBaumWelch"],
    stepName: "round",
    lastStep: LEARNING_ROUNDS,
    note: "Nobody tells it how the dice are loaded. It learns that from 1,500 other rolls, a little better with every round, and then tells the dice.",
    getSeenCount: () => ROLL_COUNT,
    getTold: (rolls, lesson, maxRounds) => {
      const { model } = getBaumWelch(FIRST_MODEL, [lesson], { maxRounds, tolerance: 0 });
      const loaded = getRequiredItem(model.emissions, 1);
      const leaving = getRequiredItem(getRequiredItem(model.transitions, 0), 1);
      return {
        told: getTold(model, rolls),
        chances: getChances(model, rolls),
        findings: [
          [
            "Sixes of the loaded die (truly 60%)",
            getReadableShare(getRequiredItem(loaded, SIDES - 1)),
          ],
          ["Changes to the loaded die (truly 5%)", getReadableShare(leaving)],
        ],
      };
    },
  },
};
