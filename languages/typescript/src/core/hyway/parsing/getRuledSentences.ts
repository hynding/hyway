import type { HywaySentence } from "../HywaySentence.js";
import { findDrawingEnding } from "./findDrawingEnding.js";
import { findParsedRule } from "./findParsedRule.js";

type Drawing = Extract<HywaySentence, { kind: "draw" }>;

const getUnknown = (line: string): HywaySentence => ({
  kind: "unknown",
  text: line.trim(),
  guard: null,
});

/** A `draw` with the lines under it as its endings; a line that is none comes first, unknown. */
const getEndedDrawing = (drawing: Drawing, lines: readonly string[]): HywaySentence[] => {
  const unread: HywaySentence[] = [];
  let ended = drawing;
  for (const line of lines) {
    const ending = findDrawingEnding(line.trim(), ended);
    if (ending === null) unread.push(getUnknown(line));
    else ended = { ...ended, ...ending };
  }
  return [...unread, ended];
};

/**
 * A sentence with the lines under it: the rules its call is handed, or the endings of a `draw`. A
 * line that is neither, or that stands under a sentence whose value is no call, comes before it as
 * an `unknown` sentence, so that writing fails with that line and not with the rule the call lacks.
 */
export function getRuledSentences(
  sentence: HywaySentence,
  lines: readonly string[],
): HywaySentence[] {
  if (lines.length === 0) return [sentence];
  if (sentence.kind === "draw") return getEndedDrawing(sentence, lines);
  const hasValue = sentence.kind === "let" || sentence.kind === "give" || sentence.kind === "set";
  if (!hasValue || sentence.value.kind !== "call") return [...lines.map(getUnknown), sentence];
  const read = lines.map((line) => ({ line, rule: findParsedRule(line.trim()) }));
  const rules = read.flatMap(({ rule }) => (rule === null ? [] : [rule]));
  const unread = read.filter(({ rule }) => rule === null).map(({ line }) => getUnknown(line));
  return [...unread, { ...sentence, value: { ...sentence.value, rules } }];
}
