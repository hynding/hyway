import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

/** The picture as it was, small: `#` for ink. */
const SMALL_PICTURE = [
  "..........",
  ".#........",
  ".#........",
  ".##..#.#..",
  ".#.#.#.#..",
  ".#.#..##..",
  ".......#..",
  ".....##...",
];
const SCALE = 3;

/** The picture as it was, each of its strokes a few pixels wide. */
export const PICTURE: readonly string[] = SMALL_PICTURE.flatMap((row) =>
  new Array<string>(SCALE).fill(Array.from(row, (pixel) => pixel.repeat(SCALE)).join("")),
);
export const PIXEL = 12;
export const GAP = 20;
export const NAME_HEIGHT = 30;
const WIDTH = 30;
export const GRID = { width: WIDTH, height: PICTURE.length };
export const SCENE = {
  width: 2 * WIDTH * PIXEL + GAP,
  height: PICTURE.length * PIXEL + NAME_HEIGHT,
};
export const ROUNDS = 20;

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "flips",
    label: "Pixels flipped in %",
    min: 0,
    max: 35,
    step: 1,
    start: "12",
  },
  {
    kind: "range",
    id: "bond",
    label: "Neighbours are alike",
    min: 1,
    max: 6,
    step: 0.5,
    start: "3",
  },
  SEED_SETTING,
  { kind: "drawn", id: "changed", pattern: /^[\d ]*$/u, start: "" },
];
