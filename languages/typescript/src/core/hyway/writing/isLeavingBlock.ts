import type { HywaySentence } from "../HywaySentence.js";

const LEAVING_KINDS: ReadonlySet<string> = new Set(["give", "stop", "refuse"]);

/** Whether the sentences always leave their item: the last is a `give`, `stop` or `refuse` with no guard. */
export function isLeavingBlock(sentences: readonly HywaySentence[]): boolean {
  const last = sentences.at(-1);
  return last !== undefined && LEAVING_KINDS.has(last.kind) && last.guard === null;
}
