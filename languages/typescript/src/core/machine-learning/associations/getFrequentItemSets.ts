import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getLabelIndices } from "../getLabelIndices.js";
import { getFrequentPlaces } from "./getFrequentPlaces.js";
import type { ItemSet } from "./ItemSet.js";

/**
 * The sets of items that are in a `minSupport` share of the baskets or more, found by Apriori: the
 * smallest sets first, the items in order of first appearance. An item counts once in a basket.
 */
export const getFrequentItemSets = <Item>(
  baskets: readonly (readonly Item[])[],
  minSupport: number,
): ItemSet<Item>[] => {
  const { distinct } = getLabelIndices(baskets.flat());
  return getFrequentPlaces(baskets, minSupport).map(({ places, baskets: held }) => ({
    items: places.map((place) => getRequiredItem(distinct, place)),
    support: held.length / baskets.length,
  }));
};
