import {
  type DecisionOutcome,
  type Direction,
  DIRECTIONS,
  getRequiredItem,
  getSteppedPoint,
  isPointInGrid,
} from "hyway/core";
import { getDrawnCells } from "../../lab/getDrawnCells.ts";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { GOAL_REWARD, GRID, PIT_REWARD, STEP_REWARD, WORLD_ROWS } from "./constants.ts";
import type { GridWorld } from "./GridWorld.ts";

const PERCENT = 100;

/** The directions one may slip to when going in another. */
const SIDES: Readonly<Record<Direction, readonly Direction[]>> = {
  up: ["left", "right"],
  down: ["left", "right"],
  left: ["up", "down"],
  right: ["up", "down"],
};

/** What a press makes of each thing in a cell; the start and the goal stay. */
const PRESSED: Readonly<Record<string, string>> = { ".": "#", "#": "x", x: "." };

/** The cells, each changed as often as it was pressed. */
const getCells = ({ changed }: LabValues): string[] => {
  const cells = getDrawnCells(WORLD_ROWS);
  for (const cell of getListedNumbers(changed)) {
    const thing = cells[cell] ?? "";
    cells[cell] = PRESSED[thing] ?? thing;
  }
  return cells;
};

/** The world that a lab's settings say. */
export const getGridWorld = (values: LabValues): GridWorld => {
  const cells = getCells(values);
  const slip = getNumberValue(values, "slip") / PERCENT;
  /** Where a step leads: back to where it began at a wall or the edge. */
  const getNext = (state: number, direction: Direction): number => {
    const place = { x: state % GRID.width, y: Math.floor(state / GRID.width) };
    const point = getSteppedPoint(place, direction);
    const next = point.y * GRID.width + point.x;
    return isPointInGrid(point, GRID.width, GRID.height) && cells[next] !== "#" ? next : state;
  };
  const getOutcome = (
    state: number,
    direction: Direction,
    probability: number,
  ): DecisionOutcome => {
    const next = getNext(state, direction);
    const thing = cells[next];
    const isDone = thing === "G" || thing === "x";
    const found = thing === "G" ? GOAL_REWARD : PIT_REWARD;
    return { probability, state: next, reward: isDone ? found : STEP_REWARD, isDone };
  };
  return {
    cells,
    process: {
      stateCount: cells.length,
      actionCount: DIRECTIONS.length,
      start: cells.indexOf("S"),
      getOutcomes: (state, action) => {
        const direction = getRequiredItem(DIRECTIONS, action);
        const straight = getOutcome(state, direction, 1 - slip);
        if (slip === 0) return [straight];
        const aside = SIDES[direction].map((side) => getOutcome(state, side, slip / 2));
        return [straight, ...aside];
      },
    },
  };
};
