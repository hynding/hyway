/** What `getItem` makes of each whole number from 0 up to `count`, which is not one of them. */
export const getCountedItems = <T>(count: number, getItem: (place: number) => T): T[] => {
  // `Array.from({ length })` makes the same list, but takes two to three times as long.
  const items: T[] = [];
  for (let place = 0; place < count; place++) items.push(getItem(place));
  return items;
};
