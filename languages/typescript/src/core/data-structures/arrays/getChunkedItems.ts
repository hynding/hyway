/** The items in order, in lists of `size`; the last list holds what is left. */
export const getChunkedItems = <T>(items: readonly T[], size: number): T[][] => {
  if (size < 1) throw new RangeError("size must be at least 1");
  return Array.from({ length: Math.ceil(items.length / size) }, (_, chunk) =>
    items.slice(chunk * size, (chunk + 1) * size),
  );
};
