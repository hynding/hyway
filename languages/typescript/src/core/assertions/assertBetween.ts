/** Throws a RangeError, "<name> must be between <low> and <high>", unless `value` is, ends included. */
export const assertBetween = (
  value: number,
  [low, high]: readonly [number, number],
  name: string,
): void => {
  if (!(value >= low && value <= high)) {
    throw new RangeError(`${name} must be between ${low} and ${high}`);
  }
};
