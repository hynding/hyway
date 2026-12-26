import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getInnerExpressions } from "./getInnerExpressions.js";
import { getReadNames } from "./getReadNames.js";
import type { HywayScope } from "./HywayScope.js";
import { isLeavingBlock } from "./isLeavingBlock.js";
import { itemKinds } from "./itemKinds.js";

/** The sentences that may change the state. */
const CHANGING_KINDS: ReadonlySet<string> = new Set(["add", "set", "do"]);

/** The name of the list the value is all of, or all but the last item of; null for any other. */
const findWhole = (value: HywayExpression): string | null => {
  if (value.kind === "name") return value.name;
  if (value.kind === "without" && value.end === "last") return findWhole(value.list);
  if (value.kind !== "choose") return null;
  const whole = findWhole(value.chosen);
  return whole === findWhole(value.otherwise) ? whole : null;
};

/** Whether the state is as it was after the sentence, wherever the item goes on from it. */
const isStill = (sentence: HywaySentence): boolean => {
  if (sentence.kind === "each") return sentence.sentences.every(isStill);
  if (sentence.kind !== "when") return !CHANGING_KINDS.has(sentence.kind);
  return sentence.branches.every(
    ({ sentences }) => isLeavingBlock(sentences) || sentences.every(isStill),
  );
};

/** The sentence with nothing in its blocks: what it says itself, before any of them runs. */
const getHead = (sentence: HywaySentence): HywaySentence => {
  if (sentence.kind === "each") return { ...sentence, sentences: [] };
  if (sentence.kind !== "when") return sentence;
  return {
    ...sentence,
    branches: sentence.branches.map((branch) => ({ ...branch, sentences: [] })),
  };
};

const countReads = (expressions: readonly HywayExpression[], name: string): number =>
  expressions.flatMap(getReadNames).filter((read) => read === name).length;

/** How often the list called `name` is searched in the expression. */
const countSearches = (expression: HywayExpression, name: string): number => {
  const isSearch =
    expression.kind === "has" && expression.list.kind === "name" && expression.list.name === name;
  const inner = getInnerExpressions(expression).map((part) => countSearches(part, name));
  return inner.reduce((sum, count) => sum + count, isSearch ? 1 : 0);
};

/** Whether the sentence is `set field to first followed by name`, where `first` is a name. */
const isPutBack = (sentence: HywaySentence, field: string, name: string): boolean => {
  if (sentence.kind !== "set" || sentence.guard !== null || sentence.field !== field) return false;
  const { value } = sentence;
  if (value.kind !== "followed" || value.first.kind !== "name") return false;
  return value.rest.kind === "name" && value.rest.name === name;
};

/** Whether the name is only searched until its list is made of it again, with nothing changed between. */
const isKept = (
  sentences: readonly HywaySentence[],
  { start, field, name }: { start: number; field: string; name: string },
): boolean => {
  const end = sentences.findIndex((other) => isPutBack(other, field, name));
  const between = sentences.slice(start + 1, end);
  if (end <= start || !between.every(isStill)) return false;
  const searches = getHeldExpressions(between.map(getHead)).reduce(
    (sum, expression) => sum + countSearches(expression, name),
    0,
  );
  return countReads(getHeldExpressions(sentences), name) === searches + 1;
};

/**
 * The names a list need not be copied for, each with the field of the state it is the start
 * of: a `let` names all of the field, or all but its last item, and the name is only searched
 * before the field is set to an item followed by it. The length of the start says it all.
 * `isListed` says which fields the language keeps in a list it can use this way.
 */
export function getKeptParts(
  { item }: HywayScope,
  isListed: (field: string) => boolean,
): ReadonlyMap<string, string> {
  const parts = new Map<string, string>();
  if (itemKinds.isCreation(item.kind)) return parts;
  item.sentences.forEach((sentence, start) => {
    if (sentence.kind !== "let") return;
    const { name, value } = sentence;
    const field = findWhole(value);
    if (field === null || !isListed(field)) return;
    if (isKept(item.sentences, { start, field, name })) parts.set(name, field);
  });
  return parts;
}
