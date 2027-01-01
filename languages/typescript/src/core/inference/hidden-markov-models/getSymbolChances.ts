import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { HiddenMarkovModel } from "./HiddenMarkovModel.js";

/** For each observation, the chance that each state shows it. */
export const getSymbolChances = (
  { emissions }: HiddenMarkovModel,
  observations: readonly number[],
): number[][] => {
  const symbolCount = emissions[0]?.length ?? 0;
  const isSymbol = (observation: number): boolean =>
    Number.isInteger(observation) && observation >= 0 && observation < symbolCount;
  if (!observations.every(isSymbol)) {
    throw new RangeError("observations must be symbols of the model");
  }
  return observations.map((symbol) => emissions.map((row) => getRequiredItem(row, symbol)));
};
