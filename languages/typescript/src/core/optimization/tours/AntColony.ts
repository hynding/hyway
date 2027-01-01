import type { RatedState } from "../RatedState.js";

/** What an ant colony has found. */
export interface AntColony {
  /** The shortest tour any ant has made; its cost is its length. */
  readonly best: RatedState<readonly number[]>;
  /** How strong the trail between each two places is: a row per place. */
  readonly trails: readonly (readonly number[])[];
}
