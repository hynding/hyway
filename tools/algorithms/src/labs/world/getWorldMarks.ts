import { DIRECTION_DELTAS, DIRECTIONS, getRequiredItem, type Vector } from "hyway/core";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Mark } from "../../lab/Mark.ts";
import { CELL, GOAL_REWARD, GRID } from "./constants.ts";

const WORTH_STRENGTH = 0.6;
const THING_STRENGTH = 0.75;
const ARROW_REACH = 25;
const HEAD_SIZE = 7;
/** An action less likely than this has no arrow. */
const LEAST_CHANCE = 0.08;
const WORTH_DROP = 33;
const GAP = 1;

/** The line of an arrow from the middle of a cell, as long as its action is likely, with its head. */
const getArrowMark = (middle: Vector, action: number, chance: number): Mark => {
  const { x, y } = DIRECTION_DELTAS[getRequiredItem(DIRECTIONS, action)];
  const reach = ARROW_REACH * chance;
  const tip = { x: middle.x + x * reach, y: middle.y + y * reach };
  const size = Math.min(HEAD_SIZE, reach);
  const getBarb = (side: number): Vector => ({
    x: tip.x - size * (x + side * y),
    y: tip.y - size * (y + side * x),
  });
  return { kind: "line", points: [middle, tip, getBarb(1), tip, getBarb(-1)], tone: "strong" };
};

/** What a cell holds that is not open ground, or null. */
const getThingMark = (
  thing: string,
  box: Omit<Extract<Mark, { kind: "cell" }>, "tone">,
): Mark | null => {
  if (thing === "#") return { ...box, tone: "strong", strength: THING_STRENGTH };
  if (thing === "G") return { ...box, tone: "good", strength: THING_STRENGTH, label: "goal" };
  return thing === "x" ? { ...box, tone: "bad", strength: THING_STRENGTH, label: "pit" } : null;
};

const THING_NAMES: Readonly<Record<string, string>> = { G: "goal", x: "pit" };

/** What was learnt of a world: what places are worth, and where to go from them. */
export const getWorldMarks = (
  cells: readonly string[],
  chances: readonly (readonly number[])[],
  worths: readonly number[] | null,
): Mark[] =>
  cells.flatMap((thing, state): Mark[] => {
    const corner = { x: (state % GRID.width) * CELL, y: Math.floor(state / GRID.width) * CELL };
    const middle = { x: corner.x + CELL / 2, y: corner.y + CELL / 2 };
    const side = CELL - 2 * GAP;
    const box = {
      kind: "cell",
      x: corner.x + GAP,
      y: corner.y + GAP,
      width: side,
      height: side,
    } as const;
    const thingMark = getThingMark(thing, box);
    const name = THING_NAMES[thing];
    if (thingMark !== null) {
      const text: Mark[] =
        name === undefined ? [] : [{ kind: "text", ...middle, text: name, tone: "strong" }];
      return [thingMark, ...text];
    }
    const worth = worths === null ? 0 : getRequiredItem(worths, state);
    const strength = Math.min(Math.abs(worth) / GOAL_REWARD, 1) * WORTH_STRENGTH;
    const marks: Mark[] = [{ ...box, tone: worth < 0 ? "second" : "first", strength }];
    getRequiredItem(chances, state).forEach((chance, action) => {
      if (chance >= LEAST_CHANCE) marks.push(getArrowMark(middle, action, chance));
    });
    const said = [
      ...(thing === "S" ? ["start"] : []),
      ...(worths === null ? [] : [getReadableNumber(worth, 1)]),
    ].join(" ");
    const place = { x: middle.x, y: middle.y + WORTH_DROP };
    return [...marks, { kind: "text", ...place, text: said, tone: "strong", size: "small" }];
  });
