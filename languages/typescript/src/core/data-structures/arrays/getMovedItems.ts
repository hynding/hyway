import { getRequiredItem } from "./getRequiredItem.js";
import type { ListMove } from "./ListMove.js";

/**
 * The lists after the last items of one have moved to the end of another, in the order they were
 * in. Lists the move does not touch are the ones given, not copies.
 */
export const getMovedItems = <T>(lists: readonly T[][], listMove: ListMove): T[][] => {
  const { from, to, count } = listMove;
  const source = getRequiredItem(lists, from);
  const target = getRequiredItem(lists, to);
  if (count > source.length) {
    throw new RangeError(`cannot move ${count} of ${source.length} items`);
  }
  const moved = [...lists];
  if (from === to) return moved;
  const start = source.length - count;
  moved[from] = source.slice(0, start);
  moved[to] = [...target, ...source.slice(start)];
  return moved;
};
