/** Whether what was thrown says what is wrong with a hyway file; anything else is a fault in hyway. */
export const isHywayProblem = (error: unknown): error is RangeError | SyntaxError =>
  error instanceof RangeError || error instanceof SyntaxError;
