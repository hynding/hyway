import { itemKinds } from "../itemKinds.js";
import { isMentioned } from "../steps/isMentioned.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The game's own functions that the written `code` of its page calls, in the order of their names. */
export const getGameFunctionNames = (
  { game, scope, expressions }: HywayPagePlan,
  code: string,
): string[] =>
  [...game.items.values()]
    .filter((item) => itemKinds.isWritten(item.kind) && scope.items.get(item.phrase) === item)
    .filter(({ wraps }) => Object.keys(wraps).length === 0)
    .map((item) => expressions.getItemName(item))
    .filter((name) => isMentioned(code, name))
    .sort();
