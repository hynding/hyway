/** A uniformly random number from `low` up to, but not including, `high`. */
export const getRandomNumber = (low: number, high: number, random: () => number): number =>
  low + random() * (high - low);
