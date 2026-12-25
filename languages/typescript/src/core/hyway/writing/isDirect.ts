import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { isFreshChange } from "./isFreshChange.js";

/** Whether the sentence leaves the item: a `give` or a `stop`. */
const isLeaving = (sentence: HywaySentence): boolean =>
  sentence.kind === "give" || sentence.kind === "stop";

/**
 * Whether a transition's sentences are guards that leave, then changes that do not depend
 * on one another, then at most a last `give`: all that can be written as one next state
 * built at the end, without a state that changes step by step. `items` are the game's.
 */
export function isDirect(
  items: ReadonlyMap<string, HywayItem>,
  sentences: readonly HywaySentence[],
): boolean {
  const changed = new Set<string>();
  return sentences.every((sentence, index) => {
    if (isLeaving(sentence)) {
      return changed.size === 0 || (sentence.guard === null && index === sentences.length - 1);
    }
    if (!isFreshChange(items, sentence, changed)) return false;
    changed.add(sentence.field);
    return true;
  });
}
