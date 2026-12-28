/** The items from the lowest `getPlace` to the highest; items in one place keep their order. */
export const getSortedItems = <T>(items: readonly T[], getPlace: (item: T) => number): T[] =>
  [...items].sort((first, second) => getPlace(first) - getPlace(second));
