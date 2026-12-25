import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedSentence } from "./getParsedSentence.js";
import { getRuledSentences } from "./getRuledSentences.js";

type Branch = Extract<HywaySentence, { kind: "when" }>["branches"][number];

/** The head of a block: `when c`, `otherwise when c` or `otherwise`, alone on its line. */
const WHEN_HEAD = /^(when|otherwise when|otherwise)(?: (.+))?$/;
/** The head of a block that runs once per item: `each _name_ in list`. */
const EACH_HEAD = /^each _([^_]+)_ in (.+)$/;
const FIRST_BRANCH = "when";
const INDENT = /^ */;

const getDepth = (line: string): number => (INDENT.exec(line)?.[0] ?? "").length;

/** The lines right after `start` that are indented deeper than `depth`. */
const getInnerLines = (lines: readonly string[], start: number, depth: number): string[] => {
  const end = lines.findIndex((line, index) => index >= start && getDepth(line) <= depth);
  return lines.slice(start, end < 0 ? lines.length : end);
};

/** Adds a block's branch to the `when` it continues, or starts a new `when`. */
const addBranch = (sentences: HywaySentence[], text: string, branch: Branch): void => {
  const latest = sentences.at(-1);
  if (!text.startsWith(FIRST_BRANCH) && latest?.kind === "when") {
    sentences[sentences.length - 1] = { ...latest, branches: [...latest.branches, branch] };
  } else {
    sentences.push({ kind: "when", branches: [branch], text, guard: null });
  }
};

/** Reads a block whose head is `each _name_ in list`; null for any other. */
const findEach = (text: string, inner: readonly string[]): HywaySentence | null => {
  const [name = "", list = ""] = getCaptures(EACH_HEAD, text) ?? [];
  if (name === "") return null;
  const sentences = getParsedSentences(inner);
  return { kind: "each", name, list: getParsedExpression(list), sentences, text, guard: null };
};

/** Adds the block whose head is `text` to `sentences`; says whether it is one. */
const addBlock = (sentences: HywaySentence[], text: string, inner: readonly string[]): boolean => {
  if (inner.length === 0) return false;
  const each = findEach(text, inner);
  if (each !== null) {
    sentences.push(each);
    return true;
  }
  const [head = "", condition = ""] = getCaptures(WHEN_HEAD, text) ?? [];
  if (head === "") return false;
  addBranch(sentences, text, {
    condition: condition === "" ? null : getParsedExpression(condition),
    sentences: getParsedSentences(inner),
  });
  return true;
};

/**
 * Reads sentences that share one depth; the deeper lines under a block's head are its own, and
 * those under any other sentence are the rules its call is handed.
 */
export function getParsedSentences(lines: readonly string[]): HywaySentence[] {
  const sentences: HywaySentence[] = [];
  const depth = getDepth(lines[0] ?? "");
  let index = 0;
  while (index < lines.length) {
    const text = (lines[index] ?? "").trim();
    const inner = getInnerLines(lines, index + 1, depth);
    if (!addBlock(sentences, text, inner)) {
      sentences.push(...getRuledSentences(getParsedSentence(text), inner));
    }
    index += inner.length + 1;
  }
  return sentences;
}
