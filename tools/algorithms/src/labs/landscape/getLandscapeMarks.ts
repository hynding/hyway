import { createPlot } from "../../lab/createPlot.ts";
import { getFieldMarks } from "../../lab/getFieldMarks.ts";
import type { Mark } from "../../lab/Mark.ts";
import { ACROSS, FIELD, SCENE, UP } from "./constants.ts";

const HIGHEST_STRENGTH = 0.7;
/** Costs are drawn by their logarithm, so that the floor of a valley shows beside its walls. */
const DARKEST_COST = 60;
const LOG_RANGE = Math.log1p(DARKEST_COST);
/** Heights are drawn in this many bands, whose edges are the lines of a map. */
const BAND_COUNT = 12;

/** Goes between points of the landscape and places of the scene. */
export const PLOT = createPlot({ size: SCENE, across: ACROSS, up: UP });

/** The heights of a landscape: the darker, the dearer. */
export const getLandscapeMarks = (getCost: (point: readonly number[]) => number): Mark[] =>
  getFieldMarks(SCENE, FIELD, (middle) => {
    const height = Math.min(Math.log1p(getCost(PLOT.getSample(middle))) / LOG_RANGE, 1);
    const band = Math.floor(height * BAND_COUNT) / BAND_COUNT;
    return { tone: "first", strength: band * HIGHEST_STRENGTH };
  });
