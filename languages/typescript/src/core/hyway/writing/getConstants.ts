import type { HywayExpression } from "../HywayExpression.js";
import { getOrderedTopics } from "./getOrderedTopics.js";
import { getTableValues } from "./getTableValues.js";
import type { HywayGame } from "./HywayGame.js";
import { itemKinds } from "./itemKinds.js";
import { requireConstantValue } from "./requireConstantValue.js";

/** A constant as every language writes it, before the words each declares it with. */
interface Constant {
  readonly phrase: string;
  readonly name: string;
  /** The number it stands for; "" for a shape and a table. */
  readonly value: string;
  /** The shape it holds; null for a number and a table. */
  readonly made: HywayExpression | null;
  /** What each row of its table makes; none for a number and a shape. */
  readonly rows: readonly HywayExpression[];
  readonly type: string;
  readonly description: readonly string[];
  /** Whether callers of the game see it: those of the game file are, a topic keeps its own. */
  readonly isPublic: boolean;
}

/**
 * The game's constants: those of its game file, then those of its topics in the layout's order.
 * Throws a RangeError for one that is not known before a game runs.
 */
export function getConstants(game: HywayGame): Constant[] {
  const topics = getOrderedTopics(game).flatMap((topic) => topic.items);
  const items = [...game.file.items, ...topics].filter(({ kind }) => itemKinds.isConstant(kind));
  return items.map((item, index) => {
    const { phrase, value, made, provides, description } = item;
    const rows = getTableValues(item);
    const later = new Set(items.slice(index).map((other) => other.phrase));
    for (const held of made === null ? rows : [made]) {
      requireConstantValue(game, held, { phrase, later });
    }
    return {
      phrase,
      name: game.map.naming.constant(phrase),
      value: value ?? "",
      made,
      rows,
      type: provides ?? "",
      description,
      isPublic: game.file.items.includes(item),
    };
  });
}
