/** Throws a RangeError, "<name> must be a whole number of at least <min>", unless `value` is one. */
export const assertWholeNumber = (value: number, min: number, name: string): void => {
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`${name} must be a whole number of at least ${min}`);
  }
};
