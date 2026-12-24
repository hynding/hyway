import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";

/** Every name an expression reads. */
const getNames = (expression: HywayExpression): string[] => {
  switch (expression.kind) {
    case "name":
      return [expression.name];
    case "is":
      return [...getNames(expression.left), ...getNames(expression.right)];
    case "or":
      return expression.terms.flatMap(getNames);
    case "call":
      return expression.inputs.flatMap(getNames);
    case "choose":
      return [expression.condition, expression.chosen, expression.otherwise].flatMap(getNames);
    case "has":
      return [...getNames(expression.list), ...getNames(expression.item)];
    case "without":
      return getNames(expression.list);
    case "followed":
      return [...getNames(expression.first), ...getNames(expression.rest)];
  }
};

/** Whether the sentence leaves the item: a `give` or a `stop`. */
const isLeaving = (sentence: HywaySentence): boolean =>
  sentence.kind === "give" || sentence.kind === "stop";

/** Whether an unguarded change neither reads nor changes again a field changed before it. */
const isFreshChange = (sentence: HywaySentence, changed: ReadonlySet<string>): boolean => {
  if ((sentence.kind !== "add" && sentence.kind !== "set") || sentence.guard !== null) return false;
  const names = [sentence.field, ...getNames(sentence.value)];
  return !names.some((name) => changed.has(name));
};

/**
 * Whether a transition's sentences are guards that leave, then changes that do not depend
 * on one another, then at most a last `give`: all that can be written as one next state
 * built at the end, without a state that changes step by step.
 */
export function isDirect(sentences: readonly HywaySentence[]): boolean {
  const changed = new Set<string>();
  return sentences.every((sentence, index) => {
    if (isLeaving(sentence)) {
      return changed.size === 0 || (sentence.guard === null && index === sentences.length - 1);
    }
    if (!isFreshChange(sentence, changed)) return false;
    if (sentence.kind === "add" || sentence.kind === "set") changed.add(sentence.field);
    return true;
  });
}
