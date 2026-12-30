import { getCaptures } from "../parsing/getCaptures.js";
import { getFormattedInput } from "./getFormattedInput.js";
import { getFormattedSentences } from "./getFormattedSentences.js";
import { getFormattedType } from "./getFormattedType.js";
import { getLineTree } from "./getLineTree.js";
import { getTreeLines } from "./getTreeLines.js";
import type { HywayLine } from "./HywayLine.js";

const INPUT = /^(?:Where|Given) (_.+)$/;
const NEXT_INPUT = /^And (_[^_]+_(?: is .+)?)$/;
const PROVIDING = /^(?:Providing|Gives)(:| .+)$/;
const REFUSAL = /^But refuses (.+)$/;
const NEXT_REFUSAL = /^And ((?:when|unless) .+ with ".*")$/;
/** The head of the logic, on a line of its own or before the first sentence. */
const LOGIC_HEAD = /^(?:How|Then)$/;
const THEN = /^Then /;
const QUESTION = "yes or no";

interface Logic {
  readonly inputs: HywayLine[];
  readonly provided: HywayLine[];
  readonly refusals: HywayLine[];
  readonly sentences: HywayLine[];
}

const getProvided = (text: string): string => {
  if (text === ":") return "Providing:";
  const type = getFormattedType(text.trim());
  return `Providing ${type === `*${QUESTION}*` ? QUESTION : type}`;
};

/** Puts a line that says what an item takes, provides or refuses where it belongs; false for any other. */
const addOpening = (logic: Logic, { text, inner }: HywayLine): boolean => {
  const isOpen = logic.sentences.length === 0;
  const find = (first: RegExp, next: RegExp): string =>
    getCaptures(first, text)?.[0] ?? (isOpen ? getCaptures(next, text)?.[0] : undefined) ?? "";
  const input = find(INPUT, NEXT_INPUT);
  const refusal = find(REFUSAL, NEXT_REFUSAL);
  const [provided] = getCaptures(PROVIDING, text) ?? [];
  if (input !== "") {
    const word = logic.inputs.length === 0 ? "Where" : "And";
    logic.inputs.push({ text: `${word} ${getFormattedInput(input)}`, inner });
  } else if (refusal !== "") {
    const words = logic.refusals.length === 0 ? "But refuses" : "And";
    logic.refusals.push({ text: `${words} ${refusal}`, inner });
  } else if (provided !== undefined) {
    logic.provided.push({ text: getProvided(provided), inner });
  } else {
    return false;
  }
  return true;
};

const getSentences = (lines: readonly HywayLine[]): HywayLine[] =>
  getFormattedSentences(lines).map((line, index) =>
    index === 0 ? { ...line, text: `Then ${line.text}` } : line,
  );

/**
 * An item's inputs, output, refusals and sentences, in that order and in the words `hyway
 * format` writes: `Where` for `Given`, `Providing` for `Gives`, and one `Then`, on the first
 * sentence.
 */
export function getFormattedLogic(lines: readonly string[]): string[] {
  const logic: Logic = { inputs: [], provided: [], refusals: [], sentences: [] };
  for (const line of getLineTree(lines)) {
    if (LOGIC_HEAD.test(line.text)) logic.sentences.push(...line.inner);
    else if (!addOpening(logic, line)) {
      logic.sentences.push({ ...line, text: line.text.replace(THEN, "") });
    }
  }
  const { inputs, provided, refusals, sentences } = logic;
  return getTreeLines([...inputs, ...provided, ...refusals, ...getSentences(sentences)]);
}
