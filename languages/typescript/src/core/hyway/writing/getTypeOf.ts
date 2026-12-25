import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getHandledExpression } from "./getHandledExpression.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

const PREDICATE = "?";
const WORDS: Readonly<Record<string, string>> = {
  yes: typeNames.yesOrNo,
  no: typeNames.yesOrNo,
  nothing: typeNames.nothing,
};
/** The phrases that take one item of a list. */
const ITEM_PHRASES: ReadonlySet<string> = new Set(["first", "last"]);
/** The phrase that counts a list's items. */
const LENGTH = "length";
const DECIMAL_POINT = ".";
const MINUS = "-";

/** What a call of `item` provides. */
const getProvided = (item: HywayItem | undefined): string =>
  item?.kind === PREDICATE ? typeNames.yesOrNo : (item?.provides ?? "");

/** One of two values: both types agree, or one is nothing and the whole may be nothing. */
const getEitherType = (chosen: string, otherwise: string): string => {
  if (chosen === typeNames.nothing) return typeNames.toOptional(otherwise);
  return otherwise === typeNames.nothing ? typeNames.toOptional(chosen) : chosen;
};

/** A word's type, a name's in scope, or what one of the game's items that takes no input provides. */
const getNameType = (scope: HywayScope, name: string): string => {
  const known = WORDS[name] ?? findReference(scope, name)?.type;
  return known ?? getProvided(scope.items.get(name));
};

/**
 * An item of a list has the type of the list's items and a field of a value the field's
 * type; any other call, what its item provides.
 */
const getCallType = (scope: HywayScope, expression: Of<"call">): string => {
  const { phrase, inputs } = expression;
  const [value] = inputs;
  const item = scope.items.get(phrase);
  if (value === undefined || inputs.length > 1) return getProvided(item);
  const type = getTypeOf(scope, value);
  if (ITEM_PHRASES.has(phrase)) return typeNames.getItem(type);
  if (phrase === LENGTH) return typeNames.count;
  return findFieldType(scope, type, phrase) ?? getProvided(item);
};

/** A number as written: one with a point is a number, one below zero an integer, any other a count. */
const getWrittenType = (text: string): string => {
  if (text.includes(DECIMAL_POINT)) return typeNames.number;
  return text.startsWith(MINUS) ? typeNames.integer : typeNames.count;
};

/**
 * Two numbers worked into one: a number when either is one or they are divided, a count
 * when two counts are added, multiplied or divided down, and an integer otherwise.
 */
const getMathType = (scope: HywayScope, expression: Of<"math">): string => {
  const types = [getTypeOf(scope, expression.left), getTypeOf(scope, expression.right)];
  if (types.includes(typeNames.number) || expression.operator === "/") return typeNames.number;
  const isCounting = expression.operator !== "-" && types.every((type) => type === typeNames.count);
  return isCounting ? typeNames.count : typeNames.integer;
};

/**
 * A list with one value per item of another. The item's name holds its type while the value
 * is read and is gone after: a name is given once, so it stands for nothing else.
 */
const getEachType = (scope: HywayScope, expression: Of<"each">): string => {
  scope.locals.set(expression.name, typeNames.getItem(getTypeOf(scope, expression.list)));
  const type = getTypeOf(scope, expression.value);
  scope.locals.delete(expression.name);
  return typeNames.toList(type);
};

const getHandlers = (scope: HywayScope): ExpressionHandlers<string> => ({
  name: (expression) => getNameType(scope, expression.name),
  number: (expression) => getWrittenType(expression.text),
  is: () => typeNames.yesOrNo,
  compare: () => typeNames.yesOrNo,
  not: () => typeNames.yesOrNo,
  or: () => typeNames.yesOrNo,
  and: () => typeNames.yesOrNo,
  has: () => typeNames.yesOrNo,
  call: (expression) => getCallType(scope, expression),
  choose: (expression) =>
    getEitherType(getTypeOf(scope, expression.chosen), getTypeOf(scope, expression.otherwise)),
  without: (expression) => getTypeOf(scope, expression.list),
  followed: (expression) => getTypeOf(scope, expression.rest),
  math: (expression) => getMathType(scope, expression),
  negate: (expression) =>
    getTypeOf(scope, expression.value) === typeNames.number ? typeNames.number : typeNames.integer,
  pick: (expression) => getTypeOf(scope, expression.left),
  range: () => typeNames.toList(typeNames.count),
  each: (expression) => getEachType(scope, expression),
  those: (expression) => getTypeOf(scope, expression.list),
  make: (expression) => expression.type,
  none: () => "",
});

/** The type of an expression; "" for a word or a phrase whose type the scope does not say. */
export function getTypeOf(scope: HywayScope, expression: HywayExpression): string {
  return getHandledExpression(expression, getHandlers(scope));
}
