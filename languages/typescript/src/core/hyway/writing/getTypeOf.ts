import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import { findReference } from "./findReference.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

const PREDICATE = "?";
const WORDS: Readonly<Record<string, string>> = {
  yes: typeNames.yesOrNo,
  no: typeNames.yesOrNo,
  nothing: typeNames.nothing,
};
/** The phrases that take one item of a list. */
const ITEM_PHRASES: ReadonlySet<string> = new Set(["first", "last"]);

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

/** An item of a list has the type of the list's items; any other call, what its item provides. */
const getCallType = (
  scope: HywayScope,
  expression: Extract<HywayExpression, { kind: "call" }>,
): string => {
  const [list] = expression.inputs;
  if (!ITEM_PHRASES.has(expression.phrase) || list === undefined) {
    return getProvided(scope.items.get(expression.phrase));
  }
  return typeNames.getItem(getTypeOf(scope, list));
};

/** The type of an expression; "" for a word or a phrase whose type the scope does not say. */
export function getTypeOf(scope: HywayScope, expression: HywayExpression): string {
  switch (expression.kind) {
    case "name":
      return getNameType(scope, expression.name);
    case "is":
    case "or":
    case "has":
      return typeNames.yesOrNo;
    case "call":
      return getCallType(scope, expression);
    case "choose":
      return getEitherType(
        getTypeOf(scope, expression.chosen),
        getTypeOf(scope, expression.otherwise),
      );
    case "without":
      return getTypeOf(scope, expression.list);
    case "followed":
      return getTypeOf(scope, expression.rest);
  }
}
