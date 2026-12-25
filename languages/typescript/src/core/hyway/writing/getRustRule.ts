import type { HywayExpression } from "../HywayExpression.js";
import type { HywayRule } from "../HywayRule.js";
import { getRuleShape } from "./getRuleShape.js";
import type { HywayScope } from "./HywayScope.js";
import type { RustNumbers } from "./RustNumbers.js";

/** What writing a rule needs of the writer of the expressions around it. */
interface Expressions {
  readonly scope: HywayScope;
  readonly numbers: RustNumbers;
  getPath(name: string): string;
  getCondition(expression: HywayExpression, word: "when" | "unless"): string;
  getGiven(expression: HywayExpression, type: string, wanted: string): string;
}

/** A rule as a closure. The names it gives hold their types while its value is written. */
export function getRustRule(rule: HywayRule, type: string, expressions: Expressions): string {
  const { scope, numbers } = expressions;
  const { items, provides } = getRuleShape(rule, type);
  for (const item of items) {
    scope.locals.set(item.name, item.type);
    numbers.locals.set(item.name, numbers.getKept(item.type, undefined));
  }
  const names = items.map((item) => expressions.getPath(item.name)).join(", ");
  const value =
    rule.word === null
      ? expressions.getGiven(rule.value, provides, numbers.getKept(provides, undefined))
      : expressions.getCondition(rule.value, rule.word);
  for (const item of items) {
    scope.locals.delete(item.name);
    numbers.locals.delete(item.name);
  }
  return `|${names}| ${value}`;
}
