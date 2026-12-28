import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import { getOrderedTopics } from "./getOrderedTopics.js";
import { getTableValues } from "./getTableValues.js";
import type { HywayGame } from "./HywayGame.js";
import { itemKinds } from "./itemKinds.js";

/** A constant as every language writes it, before the words each declares it with. */
interface Constant {
  readonly name: string;
  /** The number it stands for; "" for a table. */
  readonly value: string;
  /** What each row of its table makes; none for a number. */
  readonly rows: readonly HywayExpression[];
  readonly type: string;
  readonly description: readonly string[];
  /** Whether callers of the game see it: those of the game file are, a topic keeps its own. */
  readonly isPublic: boolean;
}

/** The game's constants: those of its game file, then those of its topics in the layout's order. */
export function getConstants(game: HywayGame): Constant[] {
  const topics = getOrderedTopics(game).flatMap((topic) => topic.items);
  return [...game.file.items, ...topics]
    .filter((item: HywayItem) => itemKinds.isConstant(item.kind))
    .map((item) => ({
      name: game.map.naming.constant(item.phrase),
      value: item.value ?? "",
      rows: getTableValues(item),
      type: item.provides ?? "",
      description: item.description,
      isPublic: game.file.items.includes(item),
    }));
}
