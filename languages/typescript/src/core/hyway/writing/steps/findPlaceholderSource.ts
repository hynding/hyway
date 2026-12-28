import type { HywayExpression } from "../../HywayExpression.js";
import type { HywaySentence } from "../../HywaySentence.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import type { HywayPlaceholderSource } from "./HywayPlaceholderSource.js";

type Source = HywayPlaceholderSource | null;
type Line<Kind extends HywayStepLine["kind"]> = Extract<HywayStepLine, { kind: Kind }>;

/** The type of a message: the text a scenario writes. */
const TEXT = "text";

/** Whether the expression is the name, or a number worked out from it, which is of its type. */
const isNamed = (expression: HywayExpression, name: string): boolean =>
  expression.kind === "math"
    ? isNamed(expression.left, name) || isNamed(expression.right, name)
    : expression.kind === "name" && expression.name === name;

/** The input of a call, or the field of a new value, that the name is handed to as it is. */
const findInValue = (value: HywayExpression, name: string): Source => {
  if (value.kind === "call") {
    const index = value.inputs.findIndex((input) => isNamed(input, name));
    if (index >= 0) return { kind: "input", phrase: value.phrase, index };
    return value.inputs.reduce<Source>((found, input) => found ?? findInValue(input, name), null);
  }
  if (value.kind !== "make") return null;
  const pair = value.pairs.find((candidate) => isNamed(candidate.value, name));
  return pair === undefined ? null : { kind: "field", owner: value.type, name: pair.name };
};

/** What is added is of the type of the list's items, or of the number it is added to. */
const findInAddition = (
  { field, value }: Extract<HywaySentence, { kind: "add" }>,
  name: string,
): Source => {
  if (!isNamed(value, name)) return findInValue(value, name);
  return { kind: "like", expression: { kind: "name", name: field }, isItem: true };
};

const findInSentence = (sentence: HywaySentence, name: string): Source => {
  if (sentence.kind === "do") {
    const { phrase, inputs } = sentence;
    return findInValue({ kind: "call", phrase, inputs, rules: [] }, name);
  }
  if (sentence.kind === "let") return findInValue(sentence.value, name);
  if (sentence.kind === "add") return findInAddition(sentence, name);
  if (sentence.kind !== "set") return null;
  if (isNamed(sentence.value, name)) return { kind: "field", owner: "", name: sentence.field };
  return findInValue(sentence.value, name);
};

const findInEach = (line: Line<"each">, name: string): Source => {
  const { list } = line;
  if (isNamed(list, name)) {
    const of = findPlaceholderSource(line.lines, line.name);
    return of === null ? null : { kind: "items", of };
  }
  const isEnd = list.kind === "range" && (isNamed(list.from, name) || isNamed(list.to, name));
  return isEnd ? { kind: "count" } : findPlaceholderSource(line.lines, name);
};

/** Either side of `<`, `<=`, `>` or `>=` is of the type of the other. */
const findInOrder = (
  order: Extract<HywayExpression, { kind: "compare" }>,
  name: string,
): Source => {
  const { left, right } = order;
  if (isNamed(right, name)) return { kind: "like", expression: left, isItem: false };
  return isNamed(left, name) ? { kind: "like", expression: right, isItem: false } : null;
};

/** The right side of `is` is of the type of the left; either may hand the name to a call. */
const findInEquality = (
  { left, right }: Extract<HywayExpression, { kind: "is" }>,
  name: string,
): Source => {
  if (isNamed(right, name)) return { kind: "like", expression: left, isItem: false };
  return findInValue(left, name) ?? findInValue(right, name);
};

/** What a search asks of each item may be about the name, and is worked out with the item at hand. */
const findInSearch = (
  { condition, name: item, list }: Extract<HywayExpression, { kind: "search" }>,
  name: string,
): Source => {
  const of = findInCondition(condition, name);
  return of === null ? null : { kind: "inner", name: item, list, of };
};

const findInCondition = (condition: HywayExpression, name: string): Source => {
  if (condition.kind === "and" || condition.kind === "or") {
    return condition.terms.reduce<Source>(
      (found, term) => found ?? findInCondition(term, name),
      null,
    );
  }
  if (condition.kind === "not") return findInCondition(condition.value, name);
  if (condition.kind === "search") return findInSearch(condition, name);
  if (condition.kind === "compare") return findInOrder(condition, name);
  if (condition.kind === "is") return findInEquality(condition, name);
  if (condition.kind === "call") return findInValue(condition, name);
  if (condition.kind === "has" && isNamed(condition.item, name)) {
    return { kind: "like", expression: condition.list, isItem: true };
  }
  return null;
};

const findInLine = (line: HywayStepLine, name: string): Source => {
  if (line.kind === "written") {
    return line.name === name ? { kind: "written", type: line.type } : null;
  }
  if (line.kind === "each") return findInEach(line, name);
  if (line.kind === "expect") return findInCondition(line.condition, name);
  if (line.kind === "refused") {
    return line.message === name
      ? { kind: "written", type: TEXT }
      : findInSentence(line.sentence, name);
  }
  return line.kind === "sentence" ? findInSentence(line.sentence, name) : null;
};

/**
 * Where the lines of a step fix the type of the placeholder called `name`: the first line
 * that says it or uses the name where one type is expected. Null when no line does.
 */
export function findPlaceholderSource(lines: readonly HywayStepLine[], name: string): Source {
  return lines.reduce<Source>((found, line) => found ?? findInLine(line, name), null);
}
