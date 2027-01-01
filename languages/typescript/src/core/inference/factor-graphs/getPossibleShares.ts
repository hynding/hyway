import { getShares } from "../../math/statistics/getShares.js";

/** The chances as shares of their sum; throws a RangeError when nothing has a chance. */
export const getPossibleShares = (chances: readonly number[]): number[] => {
  const shares = getShares(chances);
  if (shares === null) throw new RangeError("the factors rule out every combination of states");
  return shares;
};
