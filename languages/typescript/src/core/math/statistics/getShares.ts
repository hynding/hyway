/** Each amount as its share of them all, or null when they add up to 0. */
export const getShares = (amounts: readonly number[]): number[] | null => {
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  return total === 0 ? null : amounts.map((amount) => amount / total);
};
