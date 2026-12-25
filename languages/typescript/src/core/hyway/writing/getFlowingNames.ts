import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getReadNames } from "./getReadNames.js";
import type { HywayScope } from "./HywayScope.js";
import { isTakingRustIterator } from "./isTakingRustIterator.js";

/** The values made item by item, which Rust makes only as they are asked for. */
const MADE_KINDS: ReadonlySet<string> = new Set(["each", "those"]);

/** Whether the value is a call that goes through the list called `name` once. */
const isGoingThrough = (scope: HywayScope, value: HywayExpression, name: string): boolean => {
  if (value.kind !== "call") return false;
  const place = value.inputs.findIndex((input) => input.kind === "name" && input.name === name);
  return isTakingRustIterator(scope.items.get(value.phrase), place);
};

const getInnerBlocks = (sentence: HywaySentence): readonly (readonly HywaySentence[])[] => {
  if (sentence.kind === "each") return [sentence.sentences];
  return sentence.kind === "when" ? sentence.branches.map((branch) => branch.sentences) : [];
};

const getHandedNames = (scope: HywayScope, sentences: readonly HywaySentence[]): string[] =>
  sentences.flatMap((sentence, index) => {
    const next = sentences[index + 1];
    const isHanded =
      sentence.kind === "let" &&
      MADE_KINDS.has(sentence.value.kind) &&
      next !== undefined &&
      "value" in next &&
      isGoingThrough(scope, next.value, sentence.name);
    const inner = getInnerBlocks(sentence).flatMap((block) => getHandedNames(scope, block));
    return isHanded ? [sentence.name, ...inner] : inner;
  });

/**
 * The names of the lists Rust need not collect: each is made item by item by a `let`, handed
 * by the next sentence to an export that goes through it once, and read nowhere else.
 */
export function getFlowingNames(scope: HywayScope): ReadonlySet<string> {
  const { sentences } = scope.item;
  const read = getHeldExpressions(sentences).flatMap(getReadNames);
  const isReadOnce = (name: string): boolean => read.filter((other) => other === name).length === 1;
  return new Set(getHandedNames(scope, sentences).filter(isReadOnce));
}
