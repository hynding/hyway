import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getInnerExpressions } from "./getInnerExpressions.js";

const getExpressionNames = (expression: HywayExpression): string[] => [
  ...(expression.kind === "each" || expression.kind === "those" ? [expression.name] : []),
  ...(expression.kind === "call" ? expression.rules.flatMap((rule) => rule.items) : []),
  ...getInnerExpressions(expression).flatMap(getExpressionNames),
];

const getSentenceNames = (sentence: HywaySentence): string[] => {
  if (sentence.kind === "let") return [sentence.name];
  if (sentence.kind === "each") {
    return [sentence.name, ...sentence.sentences.flatMap(getSentenceNames)];
  }
  if (sentence.kind !== "when") return [];
  return sentence.branches.flatMap((branch) => branch.sentences.flatMap(getSentenceNames));
};

/** The names the sentences give things: by a `let`, an `each`, a `those` or a rule. */
export function getIntroducedNames(sentences: readonly HywaySentence[]): ReadonlySet<string> {
  const expressions = getHeldExpressions(sentences);
  return new Set([
    ...sentences.flatMap(getSentenceNames),
    ...expressions.flatMap(getExpressionNames),
  ]);
}
