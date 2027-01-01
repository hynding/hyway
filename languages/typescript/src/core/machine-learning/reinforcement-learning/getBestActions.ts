import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";

/** The best action of each state by a row of action values, or of preferences; the first of equals. */
export const getBestActions = (rows: readonly (readonly number[])[]): number[] =>
  rows.map((row) => getHighestIndex(row) ?? 0);
