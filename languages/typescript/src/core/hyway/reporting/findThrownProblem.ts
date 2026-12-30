import { isHywayProblem } from "./isHywayProblem.js";

/** What `action` throws about a hyway file, or null when it throws nothing. */
export const findThrownProblem = (action: () => unknown): RangeError | SyntaxError | null => {
  try {
    action();
    return null;
  } catch (error) {
    if (!isHywayProblem(error)) throw error;
    return error;
  }
};
