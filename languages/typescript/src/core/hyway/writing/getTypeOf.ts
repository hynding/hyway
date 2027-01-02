import type { HywayExpression } from "../HywayExpression.js";
import { getNumberType } from "../parsing/getNumberType.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { findFieldType } from "./findFieldType.js";
import { findReference } from "./findReference.js";
import { getBoundTypes } from "./getBoundTypes.js";
import { getCarriedType } from "./getCarriedType.js";
import { getEventWord } from "./getEventWord.js";
import { getHandledExpression } from "./getHandledExpression.js";
import { getProvidedType } from "./getProvidedType.js";
import { getSingular } from "./getSingular.js";
import { getWithLocals } from "./getWithLocals.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

const WORDS: Readonly<Record<string, string>> = {
  yes: typeNames.yesOrNo,
  no: typeNames.yesOrNo,
  nothing: typeNames.nothing,
};
/** The phrases that take one item of a list. */
const ITEM_PHRASES: ReadonlySet<string> = new Set(["first", "last"]);
/** The phrase that counts a list's items. */
const LENGTH = "length";

/**
 * One of two values: both types agree, one is nothing and the whole may be nothing, or one may
 * have a fraction and so may the whole.
 */
const getEitherType = (chosen: string, otherwise: string): string => {
  if (chosen === typeNames.nothing) return typeNames.toOptional(otherwise);
  if (otherwise === typeNames.nothing) return typeNames.toOptional(chosen);
  return typeNames.isNumber(chosen) && otherwise === typeNames.number ? otherwise : chosen;
};

/** A word's type, a name's in scope, or what one of the game's items that takes no input provides. */
const getNameType = (scope: HywayScope, name: string): string => {
  const known = WORDS[name] ?? findReference(scope, name)?.type;
  return known ?? getProvidedType(scope.items.get(name));
};

/**
 * The type of a list's item or of its length, or null for any other phrase. A list that may be
 * nothing gives an item or a length that may be nothing.
 */
const findListPart = (phrase: string, list: string): string | null => {
  const isItem = ITEM_PHRASES.has(phrase);
  if (!isItem && phrase !== LENGTH) return null;
  const type = isItem ? typeNames.getItem(typeNames.getPresent(list)) : typeNames.count;
  return typeNames.isOptional(list) ? typeNames.toOptional(type) : type;
};

/** What a call of a phrase that takes any inputs provides. */
const getCalledType = (scope: HywayScope, expression: Of<"call">): string => {
  const item = scope.items.get(expression.phrase);
  if (item === undefined) return "";
  return getBoundTypes(item, expression, (value, names) =>
    getWithLocals(scope, names, () => getTypeOf(scope, value)),
  ).provides;
};

/**
 * An item of a list has the type of the list's items and a field of a value the field's
 * type; any other call, what its item provides.
 */
const getCallType = (scope: HywayScope, expression: Of<"call">): string => {
  const { phrase, inputs } = expression;
  const [value] = inputs;
  if (value === undefined || inputs.length > 1) return getCalledType(scope, expression);
  const type = getTypeOf(scope, value);
  return (
    findListPart(phrase, type) ??
    findFieldType(scope, type, phrase) ??
    getCalledType(scope, expression)
  );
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
  const item = {
    name: expression.name,
    type: typeNames.getItem(getTypeOf(scope, expression.list)),
  };
  const type = getWithLocals(scope, [item], () => getTypeOf(scope, expression.value));
  return typeNames.toList(type);
};

/** The first event of a kind among those of a list, or nothing. */
const getFoundType = (scope: HywayScope, { list, event }: Of<"found">): string => {
  const events = typeNames.getItem(getTypeOf(scope, list));
  getEventWord(scope.items.get(events), event);
  return typeNames.toOptional(typeNames.toEvent(events, event));
};

const getHandlers = (scope: HywayScope): ExpressionHandlers<string> => ({
  name: (expression) => getNameType(scope, expression.name),
  number: (expression) => getNumberType(expression.text),
  is: () => typeNames.yesOrNo,
  compare: () => typeNames.yesOrNo,
  not: () => typeNames.yesOrNo,
  or: () => typeNames.yesOrNo,
  and: () => typeNames.yesOrNo,
  has: () => typeNames.yesOrNo,
  search: () => typeNames.yesOrNo,
  call: (expression) => getCallType(scope, expression),
  choose: (expression) =>
    getEitherType(getTypeOf(scope, expression.chosen), getTypeOf(scope, expression.otherwise)),
  without: (expression) => getTypeOf(scope, expression.list),
  followed: (expression) => getTypeOf(scope, expression.rest),
  math: (expression) => getMathType(scope, expression),
  negate: (expression) =>
    getTypeOf(scope, expression.value) === typeNames.number ? typeNames.number : typeNames.integer,
  pick: (expression) =>
    getEitherType(getTypeOf(scope, expression.left), getTypeOf(scope, expression.right)),
  range: () => typeNames.toList(typeNames.count),
  each: (expression) => getEachType(scope, expression),
  carried: (expression) =>
    typeNames.toList(getCarriedType(scope, getTypeOf(scope, expression.list), expression)),
  found: (expression) => getFoundType(scope, expression),
  nearest: () => typeNames.integer,
  places: () => typeNames.text,
  those: (expression) => getTypeOf(scope, expression.list),
  make: (expression) => expression.type,
  with: (expression) => getTypeOf(scope, expression.value),
  text: () => typeNames.text,
  playing: () => typeNames.count,
  none: (expression) => {
    const item = getSingular(scope, expression.plural);
    return item === "" ? "" : typeNames.toList(item);
  },
});

/** The type of an expression; "" for a word or a phrase whose type the scope does not say. */
export function getTypeOf(scope: HywayScope, expression: HywayExpression): string {
  return getHandledExpression(expression, getHandlers(scope));
}
