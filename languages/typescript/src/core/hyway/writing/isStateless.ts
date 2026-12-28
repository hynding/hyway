import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getInnerExpressions } from "./getInnerExpressions.js";
import { getIntroducedNames } from "./getIntroducedNames.js";
import type { HywayScope } from "./HywayScope.js";
import { isWrittenItem } from "./isWrittenItem.js";
import { itemKinds } from "./itemKinds.js";

type Game = Pick<HywayScope, "items" | "state" | "options">;

/** Every name an expression reads and every item it calls; a part of a value is neither. */
const getNames = (game: Game, expression: HywayExpression): string[] => [
  ...(expression.kind === "name" ? [expression.name] : []),
  ...(expression.kind === "call" && game.items.has(expression.phrase) ? [expression.phrase] : []),
  ...getInnerExpressions(expression).flatMap((inner) => getNames(game, inner)),
];

const isReading = (game: Game, item: HywayItem, seen: ReadonlySet<string>): boolean => {
  if (Object.keys(item.native).length > 0 || itemKinds.isStateful(item.kind)) return true;
  const own = getIntroducedNames(item.sentences);
  const inputs = new Set(item.inputs.map(({ name }) => name));
  const fields = new Set([...game.state.fields, ...game.options.fields].map(({ name }) => name));
  const inside = new Set([...seen, item.phrase]);
  return getHeldExpressions(item.sentences)
    .flatMap((expression) => getNames(game, expression))
    .some((name) => {
      if (own.has(name) || inputs.has(name)) return false;
      const called = game.items.get(name);
      if (called === undefined || !isWrittenItem(called)) return fields.has(name);
      return !inside.has(name) && isReading(game, called, inside);
    });
};

/**
 * Whether a function or predicate reads nothing of the game's state, itself or through another
 * item, so that it is written without the state: all it needs are its inputs.
 */
export function isStateless(game: Game, item: HywayItem): boolean {
  return isWrittenItem(item) && !isReading(game, item, new Set());
}
