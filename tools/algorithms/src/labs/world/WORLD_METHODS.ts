import {
  type DecisionProcess,
  getActorCritic,
  getBestActions,
  getPolicyGradient,
  getQLearning,
  getRequiredItem,
  getSoftmax,
  getValueIteration,
} from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import {
  ACTOR_LEARNING_RATE,
  CRITIC_LEARNING_RATE,
  DISCOUNT,
  EPISODE_STEPS,
  EPISODE_STRIDE,
  MAX_EPISODE_STEPS,
  POLICY_LEARNING_RATE,
  Q_LEARNING_RATE,
  VALUE_STEPS,
} from "./constants.ts";

/** What a method has learnt of a world. */
interface WorldKnowledge {
  /** How likely each action is in each state, by what was learnt. */
  readonly chances: readonly (readonly number[])[];
  /** What each state is taken to be worth; null for a method that does not say. */
  readonly worths: readonly number[] | null;
}

interface WorldMethod extends LabMethod {
  readonly stepName: string;
  readonly lastStep: number;
  readonly note: string;
  readonly getKnowledge: (
    process: DecisionProcess,
    step: number,
    chance: { readonly curiosity: number; readonly random: () => number },
  ) => WorldKnowledge;
}

/** Acts by what each action is worth: the best for certain. */
const getBestKnowledge = (rows: readonly (readonly number[])[]): WorldKnowledge => {
  const best = getBestActions(rows);
  return {
    chances: rows.map((row, state) => row.map((_, action) => (action === best[state] ? 1 : 0))),
    worths: rows.map((row, state) => getRequiredItem(row, getRequiredItem(best, state))),
  };
};

const EPISODES = { maxSteps: MAX_EPISODE_STEPS, discount: DISCOUNT };
const getEpisodeCount = (step: number): number => step * EPISODE_STRIDE;

/** The ways to find out how to act. */
export const WORLD_METHODS: Readonly<Record<string, WorldMethod>> = {
  "value-iteration": {
    label: "Value iteration",
    sources: [
      "machine-learning/reinforcement-learning/getValueIteration",
      "machine-learning/reinforcement-learning/getBestActions",
    ],
    stepName: "round",
    lastStep: VALUE_STEPS,
    note: "It knows the rules of the world. Each round passes what a place is worth on to the places next to it, so the worth of the goal spreads.",
    getKnowledge: (process, maxRounds) =>
      getBestKnowledge(getValueIteration(process, { discount: DISCOUNT, maxRounds })),
  },
  "q-learning": {
    label: "Q-learning",
    sources: [
      "machine-learning/reinforcement-learning/getQLearning",
      "machine-learning/reinforcement-learning/getBestActions",
    ],
    stepName: "stage",
    lastStep: EPISODE_STEPS,
    note: "It knows nothing and tries things out, 40 episodes a stage, and remembers what each action turned out to be worth. Places it hardly visits stay unsure.",
    getKnowledge: (process, step, { curiosity, random }) => {
      const learning = { learningRate: Q_LEARNING_RATE, explorationRate: curiosity };
      const options = { ...EPISODES, ...learning, episodeCount: getEpisodeCount(step) };
      return getBestKnowledge(getQLearning(process, options, random));
    },
  },
  "policy-gradient": {
    label: "Policy gradient",
    sources: ["machine-learning/reinforcement-learning/getPolicyGradient"],
    stepName: "stage",
    lastStep: EPISODE_STEPS,
    note: "It learns how likely to take each action, not what it is worth: after each episode, what led to reward grows likelier. Long arrows are likely ones.",
    getKnowledge: (process, step, { random }) => {
      const options = {
        ...EPISODES,
        learningRate: POLICY_LEARNING_RATE,
        episodeCount: getEpisodeCount(step),
      };
      const preferences = getPolicyGradient(process, options, random);
      return { chances: preferences.map(getSoftmax), worths: null };
    },
  },
  "actor-critic": {
    label: "Actor–critic",
    sources: ["machine-learning/reinforcement-learning/getActorCritic"],
    stepName: "stage",
    lastStep: EPISODE_STEPS,
    note: "The actor learns how likely to take each action; the critic learns what places are worth and tells it after every step whether that went better than expected.",
    getKnowledge: (process, step, { random }) => {
      const options = {
        ...EPISODES,
        learningRate: ACTOR_LEARNING_RATE,
        criticLearningRate: CRITIC_LEARNING_RATE,
        episodeCount: getEpisodeCount(step),
      };
      const { preferences, values } = getActorCritic(process, options, random);
      return { chances: preferences.map(getSoftmax), worths: values };
    },
  },
};
