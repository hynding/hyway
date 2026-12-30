import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getReadNames } from "./getReadNames.js";
import type { HywayScope } from "./HywayScope.js";
import { isDrawing } from "./isDrawing.js";
import { isTakingRustIterator } from "./isTakingRustIterator.js";

/** The values made item by item, which Rust makes only as they are asked for. */
const MADE_KINDS: ReadonlySet<string> = new Set(["each", "those"]);

type Let = Extract<HywaySentence, { kind: "let" }>;

const isNamed = (expression: HywayExpression | undefined, name: string): boolean =>
  expression?.kind === "name" && expression.name === name;

/** Whether the value goes through the list called `name` once, one item after another. */
const isGoingThrough = (scope: HywayScope, value: HywayExpression, name: string): boolean => {
  if (value.kind === "each" || value.kind === "those" || value.kind === "search") {
    return isNamed(value.list, name);
  }
  if (value.kind === "followed") return isNamed(value.first, name) || isNamed(value.rest, name);
  if (value.kind !== "call") return false;
  const place = value.inputs.findIndex((input) => isNamed(input, name));
  return isTakingRustIterator(scope.items.get(value.phrase), place);
};

const isMade = (sentence: HywaySentence): sentence is Let =>
  sentence.kind === "let" && MADE_KINDS.has(sentence.value.kind);

const getInnerBlocks = (sentence: HywaySentence): readonly (readonly HywaySentence[])[] => {
  if (sentence.kind === "each") return [sentence.sentences];
  return sentence.kind === "when" ? sentence.branches.map((branch) => branch.sentences) : [];
};

/** Whether the first sentence after `start` that does more than make a list goes through this one. */
const isHandedOn = (
  scope: HywayScope,
  sentences: readonly HywaySentence[],
  { name, start }: { name: string; start: number },
): boolean => {
  const later = sentences.slice(start + 1);
  const reader = later.find((other) =>
    getHeldExpressions([other]).flatMap(getReadNames).includes(name),
  );
  if (reader === undefined || !("value" in reader)) return false;
  const between = later.slice(0, later.indexOf(reader));
  return between.every(isMade) && isGoingThrough(scope, reader.value, name);
};

const getHandedNames = (scope: HywayScope, sentences: readonly HywaySentence[]): string[] =>
  sentences.flatMap((sentence, start) => {
    const inner = getInnerBlocks(sentence).flatMap((block) => getHandedNames(scope, block));
    if (!isMade(sentence) || isDrawing(scope, sentence.value)) return inner;
    const { name } = sentence;
    return isHandedOn(scope, sentences, { name, start }) ? [name, ...inner] : inner;
  });

/**
 * The names of the lists Rust need not collect: each is made item by item by a `let`, gone
 * through once by a later sentence with nothing but such lists between, and read nowhere else.
 */
export function getFlowingNames(scope: HywayScope): ReadonlySet<string> {
  const { sentences } = scope.item;
  const read = getHeldExpressions(sentences).flatMap(getReadNames);
  const isReadOnce = (name: string): boolean => read.filter((other) => other === name).length === 1;
  return new Set(getHandedNames(scope, sentences).filter(isReadOnce));
}
