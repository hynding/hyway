/** A uniformly random index into `items`, or null when it is empty. */
export const getRandomIndex = (
  items: readonly unknown[],
  random: () => number = Math.random,
): number | null =>
  items.length === 0 ? null : Math.min(items.length - 1, Math.floor(random() * items.length));
