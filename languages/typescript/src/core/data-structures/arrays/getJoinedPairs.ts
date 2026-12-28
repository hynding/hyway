import { getRequiredItem } from "./getRequiredItem.js";

/**
 * The items in order, in groups of one or two: from the start, an item and the one after it are
 * a pair when `isJoined` holds for them, and no item is in two pairs.
 */
export const getJoinedPairs = <T>(
  items: readonly T[],
  isJoined: (first: T, second: T) => boolean,
): T[][] => {
  const groups: T[][] = [];
  let index = 0;
  while (index < items.length) {
    const [first, second] = [getRequiredItem(items, index), items[index + 1]];
    const isPair = second !== undefined && isJoined(first, second);
    groups.push(isPair ? [first, second] : [first]);
    index += isPair ? 2 : 1;
  }
  return groups;
};
