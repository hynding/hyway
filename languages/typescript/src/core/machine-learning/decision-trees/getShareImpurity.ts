/** The Gini impurity of amounts that add up to `total`, one per label; 0 when there is nothing. */
export const getShareImpurity = (amounts: Iterable<number>, total: number): number => {
  if (total <= 0) return 0;
  let sumOfSquares = 0;
  for (const amount of amounts) {
    const share = amount / total;
    sumOfSquares += share * share;
  }
  return 1 - sumOfSquares;
};
