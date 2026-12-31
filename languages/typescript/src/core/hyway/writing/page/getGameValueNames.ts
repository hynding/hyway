import type { HywayItem } from "../../HywayItem.js";
import { itemKinds } from "../itemKinds.js";
import { isMentioned } from "../steps/isMentioned.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

const isValue = ({ kind, wraps }: HywayItem): boolean =>
  itemKinds.isConstant(kind) || (itemKinds.isWritten(kind) && Object.keys(wraps).length === 0);

/**
 * The game's own constants and functions that the written `code` of its page uses, in the order of
 * their names.
 */
export const getGameValueNames = (
  { game, scope, expressions }: HywayPagePlan,
  code: string,
): string[] =>
  [...game.items.values()]
    .filter((item) => isValue(item) && scope.items.get(item.phrase) === item)
    .map((item) =>
      itemKinds.isConstant(item.kind)
        ? game.map.naming.constant(item.phrase)
        : expressions.getItemName(item),
    )
    .filter((name) => isMentioned(code, name))
    .sort();
