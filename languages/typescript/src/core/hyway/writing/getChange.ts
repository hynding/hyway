import type { HywaySentence } from "../HywaySentence.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayChange } from "./HywayChange.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type Change = Extract<HywaySentence, { kind: "add" | "set" }>;

/** The type of the state's field that `sentence` changes. */
const getFieldType = (scope: HywayScope, sentence: Change): string => {
  const { field } = sentence;
  // What is changed is the state's field, also where an input of the same name hides it.
  const changed = scope.state.fields.find(({ name }) => name === field);
  if (changed !== undefined && !scope.locals.has(field)) return changed.type;
  getFound(findReference(scope, field), `the name "${field}"`);
  throw new RangeError(`hyway cannot change "${field}": it is not a field of the state`);
};

/** How a type that stands for any one type starts: `<item>`. */
const PLACEHOLDER = "<";

/** Whether a value of the type `actual` may go where `expected` is taken; a type not known may. */
const isFitting = (actual: string, expected: string): boolean =>
  actual === "" ||
  actual.startsWith(PLACEHOLDER) ||
  actual === expected ||
  (typeNames.isNumber(actual) && typeNames.isNumber(expected));

/** Refuses a value whose type is known and is not the one its field takes. */
const checkValue = (scope: HywayScope, sentence: Change, expected: string): void => {
  const actual = getTypeOf(scope, sentence.value);
  if (isFitting(actual, expected)) return;
  throw new RangeError(
    `hyway cannot write "${sentence.text}": the value is a ${actual}, not a ${expected}`,
  );
};

const getAddition = (scope: HywayScope, sentence: Change): HywayChange => {
  const { field, value } = sentence;
  const fieldType = getFieldType(scope, sentence);
  const isList = typeNames.isList(fieldType);
  if (!isList && !typeNames.isNumber(fieldType)) {
    throw new RangeError(
      `hyway cannot add to "${field}": it is a ${fieldType}, not a list or a number`,
    );
  }
  const type = typeNames.getItem(fieldType);
  checkValue(scope, sentence, type);
  return { kind: isList ? "append" : "increase", field, value, type, isOptional: false };
};

const getAssignment = (scope: HywayScope, sentence: Change): HywayChange => {
  const { field, value } = sentence;
  const fieldType = getFieldType(scope, sentence);
  const valueType = getTypeOf(scope, value);
  if (valueType === typeNames.nothing && typeNames.isOptional(fieldType)) {
    return { kind: "assign", field, value, type: fieldType, isOptional: false };
  }
  const isWhole = !typeNames.isOptional(fieldType) || valueType === fieldType;
  const type = isWhole ? fieldType : typeNames.getPresent(fieldType);
  checkValue(scope, sentence, type);
  return { kind: "assign", field, value, type, isOptional: !isWhole };
};

/**
 * The change an `add` or `set` sentence makes, for a writer. Throws a RangeError for a
 * change to anything but a field of the state, for `add` to a field that is neither a list
 * nor a number, and for a value whose type is not the one the field takes.
 */
export function getChange(scope: HywayScope, sentence: Change): HywayChange {
  return sentence.kind === "add" ? getAddition(scope, sentence) : getAssignment(scope, sentence);
}
