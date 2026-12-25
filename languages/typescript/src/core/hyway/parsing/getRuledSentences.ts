import type { HywaySentence } from "../HywaySentence.js";
import { findParsedRule } from "./findParsedRule.js";

const getUnknown = (line: string): HywaySentence => ({
  kind: "unknown",
  text: line.trim(),
  guard: null,
});

/**
 * A sentence with the lines under it as the rules its call is handed. A line that is no rule,
 * or that stands under a sentence whose value is no call, comes before it as an `unknown`
 * sentence, so that writing fails with that line and not with the rule the call lacks.
 */
export function getRuledSentences(
  sentence: HywaySentence,
  lines: readonly string[],
): HywaySentence[] {
  if (lines.length === 0) return [sentence];
  const hasValue = sentence.kind === "let" || sentence.kind === "give" || sentence.kind === "set";
  if (!hasValue || sentence.value.kind !== "call") return [...lines.map(getUnknown), sentence];
  const read = lines.map((line) => ({ line, rule: findParsedRule(line.trim()) }));
  const rules = read.flatMap(({ rule }) => (rule === null ? [] : [rule]));
  const unread = read.filter(({ rule }) => rule === null).map(({ line }) => getUnknown(line));
  return [...unread, { ...sentence, value: { ...sentence.value, rules } }];
}
