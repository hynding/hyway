import { getRequiredItem } from "hyway/core";

/**
 * Gives the item at any place of a sequence in which each follows from the one before it, and works
 * each out only once.
 */
export const createSequence = <T>(
  first: T,
  getNext: (item: T, index: number) => T,
): ((index: number) => T) => {
  const items = [first];
  return (index) => {
    while (items.length <= index) {
      items.push(getNext(getRequiredItem(items, items.length - 1), items.length));
    }
    return getRequiredItem(items, index);
  };
};
