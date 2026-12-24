import type { HywaySentence } from "../HywaySentence.js";

/** Every sentence of `sentences`, with those inside its `when` blocks in place of the blocks. */
export function getAllSentences(sentences: readonly HywaySentence[]): HywaySentence[] {
  return sentences.flatMap((sentence) =>
    sentence.kind === "when"
      ? sentence.branches.flatMap((branch) => getAllSentences(branch.sentences))
      : [sentence],
  );
}
