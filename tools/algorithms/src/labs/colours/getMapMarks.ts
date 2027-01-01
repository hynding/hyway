import { getRequiredItem } from "hyway/core";
import { getNumberedTone } from "../../lab/getNumberedTone.ts";
import type { Mark } from "../../lab/Mark.ts";
import type { Tone } from "../../lab/Tone.ts";
import { BORDERS, CHIP_PITCH, CHIP_RADIUS, REGION_RADIUS, REGIONS } from "./constants.ts";
import { getColourStatement } from "./getColourStatement.ts";

const CLOSED_STRENGTH = 0.15;
const CHIP_RISE = 50;

/** The states as far as they are coloured, and for each the colours still open to it. */
export const getMapMarks = (
  literals: ReadonlySet<number>,
  colourCount: number,
  regionCount: number,
): Mark[] => {
  const colours = Array.from({ length: colourCount }, (_, colour) => colour);
  const lines = BORDERS.filter(([, region]) => region < regionCount).map((border): Mark => ({
    kind: "line",
    points: border.map((region) => getRequiredItem(REGIONS, region)),
    tone: "muted",
  }));
  const regions = REGIONS.slice(0, regionCount).flatMap(({ name, short, x, y }, region): Mark[] => {
    const getStatement = (colour: number): number =>
      getColourStatement({ region, colour }, colourCount);
    const chosen = colours.find((colour) => literals.has(getStatement(colour)));
    const tone: Tone = chosen === undefined ? "faint" : getNumberedTone(chosen);
    const chips = colours.map((colour): Mark => {
      const isClosed = literals.has(-getStatement(colour));
      return {
        kind: "dot",
        x: x + (colour - (colourCount - 1) / 2) * CHIP_PITCH,
        y: y - CHIP_RISE,
        radius: CHIP_RADIUS,
        tone: getNumberedTone(colour),
        strength: isClosed ? CLOSED_STRENGTH : 1,
      };
    });
    return [
      { kind: "dot", x, y, radius: REGION_RADIUS, tone, label: name },
      { kind: "text", x, y, text: short, tone: "strong" },
      ...chips,
    ];
  });
  return [...lines, ...regions];
};
