import type { HywayExpression } from "../HywayExpression.js";
import type { ExpressionHandlers } from "./ExpressionHandlers.js";
import { getHandledExpression } from "./getHandledExpression.js";

type Inner = readonly HywayExpression[];

const getSides = (expression: { left: HywayExpression; right: HywayExpression }): Inner => [
  expression.left,
  expression.right,
];

const INNER: ExpressionHandlers<Inner> = {
  name: () => [],
  number: () => [],
  none: () => [],
  is: getSides,
  math: getSides,
  pick: getSides,
  compare: getSides,
  not: (expression) => [expression.value],
  or: (expression) => expression.terms,
  and: (expression) => expression.terms,
  call: (expression) => [...expression.inputs, ...expression.rules.map((rule) => rule.value)],
  choose: (expression) => [expression.condition, expression.chosen, expression.otherwise],
  has: (expression) => [expression.list, expression.item],
  without: (expression) => [expression.list],
  followed: (expression) => [expression.first, expression.rest],
  negate: (expression) => [expression.value],
  range: (expression) => [expression.from, expression.to],
  each: (expression) => [expression.list, expression.value],
  carried: (expression) => [expression.list],
  found: (expression) => [expression.list],
  nearest: (expression) => [expression.value],
  places: (expression) => [expression.value],
  those: (expression) => [expression.list, expression.condition],
  search: (expression) => [expression.list, expression.condition],
  make: (expression) => expression.pairs.map((pair) => pair.value),
  with: (expression) => [expression.value, ...expression.pairs.map((pair) => pair.value)],
  playing: (expression) => [expression.pose],
  text: (expression) => expression.parts.filter((part) => typeof part !== "string"),
};

/** The expressions that stand directly inside `expression`; none for a name, a number or an empty list. */
export function getInnerExpressions(expression: HywayExpression): Inner {
  return getHandledExpression(expression, INNER);
}
