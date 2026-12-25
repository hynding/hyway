/**
 * The first result an attempt gives, trying at most `attempts` times; null when none gives one.
 * For building something at random that does not always work out.
 */
export const getRetriedResult = <T>(attempts: number, getAttempt: () => T | null): T | null => {
  for (let tried = 0; tried < attempts; tried++) {
    const result = getAttempt();
    if (result !== null) return result;
  }
  return null;
};
