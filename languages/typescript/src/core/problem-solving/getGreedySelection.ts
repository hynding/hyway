import { getSortedItems } from "../data-structures/arrays/getSortedItems.js";
import type { SelectionRules } from "./SelectionRules.js";

/**
 * A greedy selection: goes through the items once, the lowest cost first, and takes each that goes
 * with those taken before. It never takes one back, so it is quick, and the best there is only where
 * a good first choice never spoils the rest.
 */
export const getGreedySelection = <Item>(
  items: readonly Item[],
  { getCost, canAdd }: SelectionRules<Item>,
): Item[] => {
  const selection: Item[] = [];
  for (const item of getSortedItems(items, getCost)) {
    if (canAdd(selection, item)) selection.push(item);
  }
  return selection;
};
