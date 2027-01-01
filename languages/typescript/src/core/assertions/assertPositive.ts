/** Throws a RangeError, "<name> must be above 0", unless `value` is. */
export const assertPositive = (value: number, name: string): void => {
  if (!(value > 0)) {
    throw new RangeError(`${name} must be above 0`);
  }
};
