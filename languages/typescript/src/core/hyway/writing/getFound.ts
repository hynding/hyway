/** `value`, or a RangeError saying hyway cannot find `description` when there is none. */
export const getFound = <Value>(value: Value | null | undefined, description: string): Value => {
  if (value === null || value === undefined) {
    throw new RangeError(`hyway cannot find ${description}`);
  }
  return value;
};
