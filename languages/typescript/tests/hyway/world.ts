import type { HywaySources } from "@/core/hyway/HywaySources";

/**
 * Scenario state for the hyway language steps: the hyway files a scenario writes code from.
 * `topic` is the topic a scenario gives or names; `topics` are the game's other topics.
 */
export interface HywayState {
  game: string;
  topic: string;
  topics: string[];
  wrappings: string[];
}

/** A scenario's hyway state before any file is given. */
export const getHywayState = (): HywayState => ({ game: "", topic: "", topics: [], wrappings: [] });

/** The state as the sources a writer takes: the scenario's own topic, if it has one, comes first. */
export const getSources = (state: HywayState): HywaySources => ({
  game: state.game,
  topics: [state.topic, ...state.topics].filter((topic) => topic !== ""),
  wrappings: state.wrappings,
});
