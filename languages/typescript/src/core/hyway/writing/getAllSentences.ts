import type { HywaySentence } from "../HywaySentence.js";

/** Every sentence of `sentences`, with those inside its blocks in place of the blocks. */
export function getAllSentences(sentences: readonly HywaySentence[]): HywaySentence[] {
  return sentences.flatMap((sentence) => {
    if (sentence.kind === "each") return getAllSentences(sentence.sentences);
    if (sentence.kind !== "when") return [sentence];
    return sentence.branches.flatMap((branch) => getAllSentences(branch.sentences));
  });
}
