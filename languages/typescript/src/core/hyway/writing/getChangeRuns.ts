import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { isFreshChange } from "./isFreshChange.js";

type Change = Extract<HywaySentence, { kind: "add" | "set" }>;

/**
 * The sentences in order, with each run of changes that do not depend on one another as one
 * list, so that a writer can make them all at once, and every other sentence by itself.
 */
export function getChangeRuns(
  items: ReadonlyMap<string, HywayItem>,
  sentences: readonly HywaySentence[],
): (Change[] | HywaySentence)[] {
  const runs: (Change[] | HywaySentence)[] = [];
  let run: Change[] = [];
  for (const sentence of sentences) {
    const isJoining = isFreshChange(items, sentence, new Set(run.map(({ field }) => field)));
    if (isJoining && run.length > 0) {
      run.push(sentence);
    } else if (isFreshChange(items, sentence, new Set())) {
      run = [sentence];
      runs.push(run);
    } else {
      run = [];
      runs.push(sentence);
    }
  }
  return runs;
}
