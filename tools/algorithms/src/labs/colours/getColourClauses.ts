import type { Clause } from "hyway/core";
import { BORDERS } from "./constants.ts";
import { getColourStatement } from "./getColourStatement.ts";

/**
 * What it takes to colour the first `regionCount` states: each has a colour, and no two that share a
 * border have the same one.
 */
export const getColourClauses = (regionCount: number, colourCount: number): Clause[] => {
  const colours = Array.from({ length: colourCount }, (_, colour) => colour);
  const regions = Array.from({ length: regionCount }, (_, region) => region);
  const getStatement = (region: number, colour: number): number =>
    getColourStatement({ region, colour }, colourCount);
  const coloured = regions.map((region) => colours.map((colour) => getStatement(region, colour)));
  const different = BORDERS.filter(([, region]) => region < regionCount).flatMap(
    ([region, other]) =>
      colours.map((colour) => [-getStatement(region, colour), -getStatement(other, colour)]),
  );
  return [...coloured, ...different];
};
