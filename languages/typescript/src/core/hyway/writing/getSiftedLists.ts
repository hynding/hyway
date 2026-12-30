import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getInnerExpressions } from "./getInnerExpressions.js";
import { getIntroducedNames } from "./getIntroducedNames.js";
import { getReadNames } from "./getReadNames.js";
import type { HywayScope } from "./HywayScope.js";
import type { HywaySift } from "./HywaySift.js";
import type { HywaySiftStage } from "./HywaySiftStage.js";
import { isDrawing } from "./isDrawing.js";
import { itemKinds } from "./itemKinds.js";

type Making = Extract<HywaySentence, { kind: "let" | "give" }> & {
  readonly value: HywaySiftStage;
};

const STAGE_KINDS: ReadonlySet<string> = new Set(["each", "those", "search"]);
/** What a list goes by that is handed back without a name that fits it. */
const UNNAMED = { each: "made", those: "kept", search: "" };

/** Whether the sentence names or hands back such a list, or hands back what a search finds. */
const isMaking = (scope: HywayScope, sentence: HywaySentence | undefined): sentence is Making => {
  if (sentence?.guard !== null) return false;
  if (sentence.kind !== "let" && sentence.kind !== "give") return false;
  if (sentence.kind === "give" && itemKinds.isStateful(scope.item.kind)) return false;
  if (sentence.kind === "let" && sentence.value.kind === "search") return false;
  return STAGE_KINDS.has(sentence.value.kind);
};

/** What a stage works out for each item. */
const getAsked = (stage: HywaySiftStage): HywayExpression =>
  stage.kind === "each" ? stage.value : stage.condition;

/** Every name the expression reads; what it calls goes by a name of its own in TypeScript. */
const getNames = (expression: HywayExpression): string[] => [
  ...(expression.kind === "name" ? [expression.name] : []),
  ...getInnerExpressions(expression).flatMap(getNames),
];

/** Whether the stages may take turns item by item, each under the names it has in the hyway file. */
const isOneLoop = (scope: HywayScope, stages: readonly HywaySiftStage[]): boolean => {
  const drawing = stages.filter((stage) => isDrawing(scope, getAsked(stage)));
  const isSearching = stages.some(({ kind }) => kind === "search");
  // A loop draws in the order the lists would only where one stage draws, and for every item.
  if (drawing.length > (isSearching ? 0 : 1)) return false;
  return stages.every((stage, index) => {
    const read = getNames(getAsked(stage));
    const next = stages[index + 1];
    const isCounting = index === 0 && stage.list.kind === "range";
    if (!isCounting && !read.includes(stage.name)) return false;
    if (index === 0 && getNames(stage.list).includes(stage.name)) return false;
    // A name for the next stage's item must not hide one that this stage reads.
    return next === undefined || stage.kind !== "each" || !read.includes(next.name);
  });
};

/** Whether a loop is worth it: two lists become one, or a run of numbers need not be listed. */
const isSaving = ([first, ...others]: readonly HywaySiftStage[]): boolean =>
  others.length > 0 || (first?.kind !== "each" && first?.list.kind === "range");

/** The sentences from `start` on of which each goes through the list the one before it names. */
const getChain = (
  scope: HywayScope,
  sentences: readonly HywaySentence[],
  start: number,
): Making[] => {
  const read = getHeldExpressions(scope.item.sentences).flatMap(getReadNames);
  const chain: Making[] = [];
  for (const sentence of sentences.slice(start)) {
    if (!isMaking(scope, sentence)) break;
    const last = chain.at(-1);
    if (last?.kind === "let") {
      const { list } = sentence.value;
      const isNext = list.kind === "name" && list.name === last.name;
      if (!isNext || read.filter((name) => name === last.name).length > 1) break;
    }
    chain.push(sentence);
    if (sentence.kind === "give") break;
  }
  return chain;
};

/** What the last list goes by: its own name, or that of the one it holds the items of. */
const getKeptName = (chain: readonly Making[]): string => {
  const [last, before] = [...chain].reverse();
  if (last === undefined) return "";
  if (last.kind === "let") return last.name;
  const isSame = last.value.kind === "those" && before?.kind === "let";
  return isSame ? before.name : UNNAMED[last.value.kind];
};

const getSift = (chain: readonly Making[]): HywaySift => ({
  stages: chain.map(({ value }) => value),
  name: getKeptName(chain),
  isGiven: chain.at(-1)?.kind === "give",
});

/** Whether the item already has a name that a list without one would go by. */
const isTaken = ({ item }: HywayScope, { name }: HywaySift): boolean =>
  Object.values(UNNAMED).includes(name) &&
  (getIntroducedNames(item.sentences).has(name) ||
    item.inputs.some((input) => input.name === name));

/**
 * The sentences of a block that are written as one loop, by the first of them; the others, which
 * that loop stands for too, have null.
 */
export function getSiftedLists(
  scope: HywayScope,
  sentences: readonly HywaySentence[],
): ReadonlyMap<HywaySentence, HywaySift | null> {
  const sifted = new Map<HywaySentence, HywaySift | null>();
  sentences.forEach((sentence, start) => {
    if (sifted.has(sentence)) return;
    const chain = getChain(scope, sentences, start);
    const sift = getSift(chain);
    if (!isSaving(sift.stages) || !isOneLoop(scope, sift.stages)) return;
    if (sift.isGiven && isTaken(scope, sift)) return;
    for (const other of chain) sifted.set(other, null);
    sifted.set(sentence, sift);
  });
  return sifted;
}
