import type { GridPoint } from "hyway/core";
import type { Mark } from "../../lab/Mark.ts";
import type { Tone } from "../../lab/Tone.ts";
import { CELL, GOAL, GROUND_COST, MARGIN, START } from "./constants.ts";
import type { PathMap } from "./PathMap.ts";

const MUD_STRENGTH = 0.28;
const WALL_STRENGTH = 0.8;

/** A cell of the map in a colour. */
const getCellMark = ({ x, y }: GridPoint, tone: Tone, strength: number): Mark => ({
  kind: "cell",
  x: x * CELL,
  y: y * CELL,
  width: CELL,
  height: CELL,
  tone,
  strength,
});

const getNamedPlace = ({ x, y }: GridPoint, text: string, tone: Tone): Mark[] => [
  {
    kind: "dot",
    x: (x + 1 / 2) * CELL,
    y: (y + 1 / 2) * CELL,
    radius: CELL / 2 - MARGIN,
    tone,
    label: text,
  },
  {
    kind: "text",
    x: (x + 1 / 2) * CELL,
    y: y * CELL - 2 * MARGIN,
    tone: "strong",
    text,
    size: "small",
  },
];

/** The ground, mud and walls of a map, what was found on it, and where the way begins and ends. */
export const getMapMarks = ({ costs, getPoint }: PathMap, found: readonly Mark[]): Mark[] => [
  ...costs.flatMap((cost, node) => {
    if (cost === null) return [getCellMark(getPoint(node), "strong", WALL_STRENGTH)];
    return cost === GROUND_COST ? [] : [getCellMark(getPoint(node), "fourth", MUD_STRENGTH)];
  }),
  ...found,
  ...getNamedPlace(START, "start", "first"),
  ...getNamedPlace(GOAL, "goal", "good"),
];
