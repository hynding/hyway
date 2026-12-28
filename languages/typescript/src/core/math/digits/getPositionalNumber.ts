/** The number its digits write in a base, the highest digit first; 0 for no digits. */
export const getPositionalNumber = (digits: readonly number[], base: number): number =>
  digits.reduce((number, digit) => number * base + digit, 0);
