import type { WeightedEdge } from "@/core/search/paths/WeightedEdge";

/** Scenario state for the search, optimization and other algorithm steps. */
export interface AlgorithmsState {
  /** The edges that leave each node of the scenario's graph. */
  edges: WeightedEdge[][];
  /** Rows of numbers a scenario gives: estimates, places, observations. */
  rows: number[][];
  /** Texts a scenario gives, by what they are. */
  texts: Map<string, string>;
  /** What the last action gave, as text, by what it is. */
  results: Map<string, string>;
}

export const getAlgorithmsState = (): AlgorithmsState => ({
  edges: [],
  rows: [],
  texts: new Map(),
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
