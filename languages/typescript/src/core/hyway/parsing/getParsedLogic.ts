import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedSentence } from "./getParsedSentence.js";
import { getRuledSentences } from "./getRuledSentences.js";

type Branch = Extract<HywaySentence, { kind: "when" }>["branches"][number];

const INPUT = /^(?:Where|And) _([^_]+)_(?: is (.+))?$/;
const PROVIDING = /^Providing (.+)$/;
/** Under `Providing`: the type one language keeps what is provided in. */
const WRITTEN_AS = /^\s+In (\w+), written as (.+)$/;
const THEN = /^Then /;
/** The head of a block: `when c`, `otherwise when c` or `otherwise`, alone on its line. */
const BLOCK_HEAD = /^(when|otherwise when|otherwise)(?: (.+))?$/;
const FIRST_BRANCH = "when";
/** A `But refuses` line: read past for now, since no writer writes a refusal yet. */
const REFUSAL = "But ";
const TYPE_MARK = "*";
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

/**
 * Reads sentences that share one depth; the deeper lines under a block's head are its own, and
 * those under any other sentence are the rules its call is handed.
 */
const getSentences = (lines: readonly string[]): HywaySentence[] => {
  const sentences: HywaySentence[] = [];
  const depth = getDepth(lines[0] ?? "");
  let index = 0;
  while (index < lines.length) {
    const text = (lines[index] ?? "").trim();
    const inner = getInnerLines(lines, index + 1, depth);
    const [head = "", condition = ""] = getCaptures(BLOCK_HEAD, text) ?? [];
    if (head !== "" && inner.length > 0) {
      addBranch(sentences, text, {
        condition: condition === "" ? null : getParsedExpression(condition),
        sentences: getSentences(inner),
      });
    } else {
      sentences.push(...getRuledSentences(getParsedSentence(text), inner));
    }
    index += inner.length + 1;
  }
  return sentences;
};

/** The language and type of an `In language, written as type` line; nothing for another line. */
const getWrittenAs = (line: string): [string, string][] => {
  const [language = "", written = ""] = getCaptures(WRITTEN_AS, line) ?? [];
  return language === "" ? [] : [[language, written]];
};

/**
 * Reads an item's `Where`, `Providing` and `Then` lines, and the `In language, written as
 * type` lines under `Providing`; an input with no type takes its name's.
 */
export function getParsedLogic(
  lines: readonly string[],
): Pick<HywayItem, "inputs" | "provides" | "providedAs" | "sentences"> {
  const inputs: { name: string; type: string }[] = [];
  const logic: string[] = [];
  let provides: string | null = null;
  for (const line of lines.filter((candidate) => !WRITTEN_AS.test(candidate))) {
    const input = logic.length === 0 ? getCaptures(INPUT, line) : null;
    const providing = getCaptures(PROVIDING, line);
    if (input !== null) {
      const [name = "", type = ""] = input;
      inputs.push({ name, type: (type === "" ? name : type).replaceAll(TYPE_MARK, "") });
    } else if (providing !== null) {
      provides = (providing[0] ?? "").replaceAll(TYPE_MARK, "");
    } else if (!line.startsWith(REFUSAL)) {
      logic.push(line.replace(THEN, ""));
    }
  }
  const providedAs = Object.fromEntries(lines.flatMap(getWrittenAs));
  return { inputs, provides, providedAs, sentences: getSentences(logic) };
}
