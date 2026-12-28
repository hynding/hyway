/** A uniformly random whole number from one bound to the other, both included, in either order. */
export const getRandomInteger = (
  bound = 0,
  otherBound = 0,
  random: () => number = Math.random,
): number => {
  const min = Math.min(bound, otherBound);
  const max = Math.max(bound, otherBound);
  return Math.floor(random() * (max - min + 1)) + min;
};
