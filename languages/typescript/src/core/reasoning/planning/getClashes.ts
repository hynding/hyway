import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";

/** For each item up to a count, the items that `isClash` tells it clashes with; it goes both ways. */
export const getClashes = (
  count: number,
  isClash: (item: number, other: number) => boolean,
): ReadonlySet<number>[] => {
  const clashes = Array.from({ length: count }, () => new Set<number>());
  clashes.forEach((others, item) => {
    for (let other = 0; other < item; other++) {
      if (!isClash(item, other)) continue;
      others.add(other);
      getRequiredItem(clashes, other).add(item);
    }
  });
  return clashes;
};
