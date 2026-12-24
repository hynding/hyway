import type { HywaySentence } from "../HywaySentence.js";

/** Whether the sentences always leave their item: the last is a `give` or a `stop` with no guard. */
export function isLeavingBlock(sentences: readonly HywaySentence[]): boolean {
  const last = sentences.at(-1);
  return (last?.kind === "give" || last?.kind === "stop") && last.guard === null;
}
