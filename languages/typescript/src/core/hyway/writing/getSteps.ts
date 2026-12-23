import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { HywayStep } from "./HywayStep.js";

type Change = Exclude<HywaySentence, { kind: "give" }>;

const LIST = "list of ";
const OPTIONAL = " or nothing";
const NOTHING = "nothing";
/** The number types: a value of one may be put where another is expected. */
const NUMBERS: ReadonlySet<string> = new Set(["count", "integer", "number"]);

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
  }
};

const getRefusal = (sentence: HywaySentence, reason: string): RangeError =>
  new RangeError(`hyway cannot write "${sentence.text}" yet: ${reason}`);

/**
 * Refuses a sentence that runs after a change and depends on it. One language changes the
 * state in place and another builds the next state at the end, so they would part ways.
 */
const checkOrder = (sentence: HywaySentence, changed: ReadonlySet<string>): void => {
  if (changed.size === 0) return;
  if (sentence.kind === "give" && sentence.guard !== null) {
    throw getRefusal(sentence, "it leaves after a change to the state");
  }
  const read = [sentence.value, ...(sentence.guard === null ? [] : [sentence.guard.condition])]
    .flatMap(getNames)
    .find((name) => changed.has(name));
  if (read !== undefined) throw getRefusal(sentence, `it reads "${read}" after a change to it`);
  if (sentence.kind !== "give" && changed.has(sentence.field)) {
    throw getRefusal(sentence, `"${sentence.field}" is changed twice`);
  }
};

/** The type of the state's field that `sentence` changes. */
const getFieldType = (scope: HywayScope, sentence: Change): string => {
  const { field } = sentence;
  const reference = getFound(findReference(scope, field), `the name "${field}"`);
  if (reference.owner !== "state") {
    throw new RangeError(`hyway cannot change "${field}": it is not a field of the state`);
  }
  return reference.type;
};

const isFitting = (actual: string, expected: string): boolean =>
  actual === "" || actual === expected || (NUMBERS.has(actual) && NUMBERS.has(expected));

/** Refuses a named value whose type is not the one its field takes. */
const checkValue = (scope: HywayScope, sentence: Change, expected: string): void => {
  const actual = getTypeOf(scope, sentence.value);
  if (isFitting(actual, expected)) return;
  const name = getNames(sentence.value).join(", ");
  throw new RangeError(
    `hyway cannot put "${name}" in "${sentence.field}": it is a ${actual}, not a ${expected}`,
  );
};

const getAddStep = (scope: HywayScope, sentence: Change): HywayStep => {
  const { field, value } = sentence;
  const fieldType = getFieldType(scope, sentence);
  const isList = fieldType.startsWith(LIST);
  if (!isList && !NUMBERS.has(fieldType)) {
    throw new RangeError(
      `hyway cannot add to "${field}": it is a ${fieldType}, not a list or a number`,
    );
  }
  const type = isList ? fieldType.slice(LIST.length) : fieldType;
  checkValue(scope, sentence, type);
  return { kind: isList ? "append" : "increase", field, value, type };
};

const getSetStep = (scope: HywayScope, sentence: Change): HywayStep => {
  const { field, value } = sentence;
  const fieldType = getFieldType(scope, sentence);
  const isNothing = value.kind === "name" && value.name === NOTHING;
  if (!fieldType.endsWith(OPTIONAL) || getTypeOf(scope, value) === fieldType) {
    if (!isNothing) checkValue(scope, sentence, fieldType);
    return { kind: "assign", field, value, type: fieldType, isOptional: false };
  }
  const type = fieldType.slice(0, -OPTIONAL.length);
  if (!isNothing) checkValue(scope, sentence, type);
  return { kind: "assign", field, value, type, isOptional: !isNothing };
};

/**
 * The item's sentences as steps for a writer, in order. Throws a RangeError for what no
 * writer can write the same way in every language yet: a change to anything but a field of
 * the state, `add` to a field that is neither a list nor a number, a named value of the
 * wrong type, a field changed twice, and a guarded `give` or a read of a field after a
 * change to it.
 */
export function getSteps(scope: HywayScope): HywayStep[] {
  const changed = new Set<string>();
  return scope.item.sentences.map((sentence) => {
    checkOrder(sentence, changed);
    if (sentence.kind === "give") {
      return { kind: "give", value: sentence.value, guard: sentence.guard };
    }
    const step =
      sentence.kind === "add" ? getAddStep(scope, sentence) : getSetStep(scope, sentence);
    changed.add(sentence.field);
    return step;
  });
}
