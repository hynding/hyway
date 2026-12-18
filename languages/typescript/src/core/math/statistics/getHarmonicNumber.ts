/** The nth harmonic number, 1 + 1/2 + ... + 1/n, summed from 1 up; 0 for n = 0. */
export const getHarmonicNumber = (n: number): number => {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError("n must be a whole number of at least 0");
  }
  let total = 0;
  for (let k = 1; k <= n; k++) {
    total += 1 / k;
  }
  return total;
};
