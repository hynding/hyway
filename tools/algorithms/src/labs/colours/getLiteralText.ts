import { getRequiredItem } from "hyway/core";
import { COLOUR_NAMES, REGIONS } from "./constants.ts";

/** What a statement or its opposite says, such as `SA is not blue`. */
export const getLiteralText = (literal: number, colourCount: number): string => {
  const statement = Math.abs(literal) - 1;
  const { short } = getRequiredItem(REGIONS, Math.floor(statement / colourCount));
  const colour = getRequiredItem(COLOUR_NAMES, statement % colourCount);
  return `${short} is ${literal > 0 ? "" : "not "}${colour}`;
};
