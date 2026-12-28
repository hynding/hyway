import type { HywayExpression } from "../HywayExpression.js";
import type { HywayRule } from "../HywayRule.js";
import { getRuleShape } from "./getRuleShape.js";
import type { HywayScope } from "./HywayScope.js";
import type { RustNumbers } from "./RustNumbers.js";
import type { RustOwnership } from "./RustOwnership.js";
import { typeNames } from "./typeNames.js";

/** What writing a rule needs of the writer of the expressions around it. */
interface Expressions {
  readonly scope: HywayScope;
  readonly numbers: RustNumbers;
  readonly ownership: RustOwnership;
  getPath(name: string): string;
  getTypeName(type: string): string;
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
  getGiven(expression: HywayExpression, type: string, wanted: string): string;
}

/** The number type an export hands a rule, or expects of it; only exports take rules so far. */
const getLibraryType = (scope: HywayScope, type: string): string =>
  typeNames.isNumber(type) ? scope.libraryTypes[type] : "";

/** A rule as a closure. The names it gives hold their types while its value is written. */
export function getRustRule(rule: HywayRule, type: string, expressions: Expressions): string {
  const { scope, numbers, ownership } = expressions;
  const { items, provides } = getRuleShape(rule, type);
  for (const item of items) {
    scope.locals.set(item.name, item.type);
    numbers.locals.set(item.name, getLibraryType(scope, item.type));
    // An export lends a rule what cannot be copied bit by bit.
    if (!ownership.isCopied(item.type)) ownership.lent.add(item.name);
  }
  // Rust can tell the type of what it is handed but not, in a struct of rules, that it is lent.
  const names = items
    .map((item) => {
      const path = expressions.getPath(item.name);
      const isNamed = !ownership.isCopied(item.type) && !typeNames.isList(item.type);
      return isNamed ? `${path}: &${expressions.getTypeName(item.type)}` : path;
    })
    .join(", ");
  const value =
    rule.word === null
      ? expressions.getGiven(rule.value, provides, getLibraryType(scope, provides))
      : expressions.getCondition(rule.value, rule.word);
  for (const item of items) {
    scope.locals.delete(item.name);
    numbers.locals.delete(item.name);
    ownership.lent.delete(item.name);
  }
  return `|${names}| ${value}`;
}
