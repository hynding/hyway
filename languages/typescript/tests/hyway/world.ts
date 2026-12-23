import type { HywaySources } from "@/core/hyway/HywaySources";

/** Scenario state for the hyway language steps: the hyway files a scenario writes code from. */
export interface HywayState {
  game: string;
  topic: string;
  wrappings: string[];
}

/** A scenario's hyway state before any file is given. */
export const getHywayState = (): HywayState => ({ game: "", topic: "", wrappings: [] });

/** The state as the sources a writer takes. */
export const getSources = (state: HywayState): HywaySources => ({ ...state });
