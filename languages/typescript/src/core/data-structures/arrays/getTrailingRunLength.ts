/** How many equal items there are at the end of a list; 0 for an empty one. */
export const getTrailingRunLength = (items: readonly unknown[]): number => {
  const last = items.at(-1);
  let start = items.length;
  while (start > 0 && items[start - 1] === last) start--;
  return items.length - start;
};
