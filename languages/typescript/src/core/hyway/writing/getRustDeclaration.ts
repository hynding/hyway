import type { HywaySentence } from "../HywaySentence.js";
import { getTypeOf } from "./getTypeOf.js";
import { isCollected } from "./isCollected.js";
import type { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

type Let = Extract<HywaySentence, { kind: "let" }>;

/** The value a name is given: a borrow of an item that stays in its list, or a value of its own. */
const getNamedValue = (expressions: RustExpressions, { name, value }: Let): string => {
  const { ownership, scope } = expressions;
  const type = getTypeOf(scope, value);
  if (!ownership.isLendable(value)) return expressions.getGiven(value, type, "");
  const lent = `&${expressions.getValue(value, type)}`;
  ownership.lent.add(name);
  return lent;
};

/** A `let` as Rust. The name holds its value's type, and its number type, from here on. */
export function getRustDeclaration(expressions: RustExpressions, sentence: Let): string {
  const { numbers, lists, scope } = expressions;
  const { name, value } = sentence;
  const type = getTypeOf(scope, value);
  const unmade = lists.findUnmade(name, value);
  const written = unmade ?? getNamedValue(expressions, sentence);
  numbers.locals.set(name, numbers.getNatural(value));
  if (typeNames.isList(type)) numbers.localItems.set(name, numbers.getItemType(value));
  scope.locals.set(name, type);
  if (unmade !== null) return unmade;
  // A list made item by item does not say what it is collected into, so the name says it.
  const kept = isCollected(value) ? ": Vec<_>" : "";
  return `let ${expressions.getPath(name)}${kept} = ${written};`;
}
