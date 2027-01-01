import type { Factor } from "@/core/inference/factor-graphs/Factor";
import type { HiddenMarkovModel } from "@/core/inference/hidden-markov-models/HiddenMarkovModel";
import type { GaussianPart } from "@/core/inference/mixtures/GaussianPart";
import type { ClusterMerge } from "@/core/machine-learning/clustering/ClusterMerge";
import type { PrincipalComponents } from "@/core/machine-learning/components/PrincipalComponents";
import type { WeightedEdge } from "@/core/search/paths/WeightedEdge";
import type { HornRule } from "@/core/reasoning/chaining/HornRule";
import type { PlanningAction } from "@/core/reasoning/planning/PlanningAction";

/** Scenario state for the search, optimization and other algorithm steps. */
export interface AlgorithmsState {
  /** The edges that leave each node of the scenario's graph. */
  edges: WeightedEdge[][];
  /** Rows of numbers a scenario gives: estimates, places, observations. */
  rows: number[][];
  /** Texts a scenario gives, by what they are. */
  texts: Map<string, string>;
  /** The clusters a scenario merged. */
  merges: ClusterMerge[];
  /** The principal components a scenario found. */
  components: PrincipalComponents | null;
  /** A row of places to act in, and how often a step works out or slips. */
  row: { placeCount: number; stepChance: number; slipChance: number };
  /** The hidden Markov model a scenario gives or learns. */
  hiddenMarkovModel: HiddenMarkovModel;
  /** The parts of the mixture a scenario found. */
  parts: readonly GaussianPart[];
  /** How many states each variable of the scenario's factor graph has, and its factors. */
  stateCounts: number[];
  factors: Factor[];
  /** What a scenario knows to hold, and the rules for what follows. */
  facts: string[];
  rules: HornRule<string>[];
  /** What can be done in a scenario that plans. */
  actions: PlanningAction<string>[];
  /** What the last action gave, as text, by what it is. */
  results: Map<string, string>;
}

export const getAlgorithmsState = (): AlgorithmsState => ({
  edges: [],
  rows: [],
  texts: new Map(),
  merges: [],
  components: null,
  row: { placeCount: 0, stepChance: 1, slipChance: 0 },
  hiddenMarkovModel: { start: [], transitions: [], emissions: [] },
  parts: [],
  stateCounts: [],
  factors: [],
  facts: [],
  rules: [],
  actions: [],
  results: new Map(),
});

/** What the last action gave under `name`; fails when it gave no such thing. */
export const getResult = ({ results }: AlgorithmsState, name: string): string => {
  const result = results.get(name);
  if (result === undefined) throw new Error(`no ${name}: add a step that gives one`);
  return result;
};

/** The text the scenario gave as `name`; fails when it gave none. */
export const getText = ({ texts }: AlgorithmsState, name: string): string => {
  const text = texts.get(name);
  if (text === undefined) throw new Error(`no ${name}: add a step that gives it`);
  return text;
};
