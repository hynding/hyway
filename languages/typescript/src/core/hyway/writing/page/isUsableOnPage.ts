import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { isStateless } from "../isStateless.js";
import { itemKinds } from "../itemKinds.js";

/**
 * Whether a page may name an item of its game: a type, a wrapping, a constant of the game file, or a
 * function for all to call that reads no state, since a page has only a snapshot to work with.
 */
export const isUsableOnPage = (game: HywayGame, item: HywayItem): boolean => {
  if (Object.keys(item.wraps).length > 0) return true;
  if (itemKinds.isConstant(item.kind)) return game.file.items.includes(item);
  return !itemKinds.isWritten(item.kind) || (!item.isPrivate && isStateless(game, item));
};
