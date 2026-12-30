import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";

type Block = Extract<HywaySentence, { kind: "when" | "each" }>;
type Drawing = Extract<HywaySentence, { kind: "draw" }>;

/** The expressions at the head of a block: the conditions of its branches, or its list. */
const getHead = (block: Block): readonly HywayExpression[] =>
  block.kind === "each"
    ? [block.list]
    : block.branches.map(({ condition }) => condition).filter((held) => held !== null);

const getDrawn = (drawing: Drawing): readonly HywayExpression[] => {
  const { at, wide, high, turn, id, shaking, glowing, posed, scrolledBy, faded } = drawing;
  return [
    ...drawing.picture,
    ...[at, wide, high, turn, id, shaking, glowing, scrolledBy, faded],
    ...(posed === null ? [] : [posed.pose, posed.ticks]),
    ...drawing.motions.flatMap(({ place, after, condition }) => [
      place?.value ?? null,
      after,
      condition,
    ]),
    ...drawing.blanks.map(({ value }) => value),
    ...(drawing.pressed?.inputs ?? []),
    ...(drawing.swiped?.inputs ?? []),
    ...(drawing.named ?? []),
  ].filter((held) => held !== null && typeof held !== "string");
};

/** The expressions a sentence says itself, without its guard and the sentences of a block. */
const getOwn = (sentence: HywaySentence): readonly HywayExpression[] => {
  if (sentence.kind === "when" || sentence.kind === "each") return getHead(sentence);
  if ("value" in sentence) return [sentence.value];
  if ("inputs" in sentence) return sentence.inputs;
  if ("pairs" in sentence) return sentence.pairs.map((pair) => pair.value);
  if (sentence.kind === "draw") return getDrawn(sentence);
  if (sentence.kind !== "refuse") return [];
  return sentence.message.filter((part) => typeof part !== "string");
};

const getInner = (sentence: HywaySentence): readonly HywaySentence[] => {
  if (sentence.kind === "each") return sentence.sentences;
  if (sentence.kind !== "when") return [];
  return sentence.branches.flatMap((branch) => branch.sentences);
};

/** Every expression that stands directly in one of the sentences, or in one inside its blocks. */
export function getHeldExpressions(sentences: readonly HywaySentence[]): HywayExpression[] {
  return sentences.flatMap((sentence) => [
    ...getOwn(sentence),
    ...(sentence.guard === null ? [] : [sentence.guard.condition]),
    ...getHeldExpressions(getInner(sentence)),
  ]);
}
