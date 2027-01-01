/** Throws a RangeError unless a target has a number for each output. */
export const assertTarget = (outputs: readonly number[], target: readonly number[]): void => {
  if (target.length !== outputs.length) {
    throw new RangeError("target must have as many numbers as the network has outputs");
  }
};
