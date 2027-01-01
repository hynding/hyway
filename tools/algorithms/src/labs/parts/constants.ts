import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

/** The pictures: digits of five by seven pixels, `#` for ink. */
export const DIGITS: readonly (readonly string[])[] = [
  ["#####", "#...#", "#...#", "#...#", "#...#", "#...#", "#####"],
  ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  ["#####", "....#", "....#", "#####", "#....", "#....", "#####"],
  ["#####", "....#", "....#", "#####", "....#", "....#", "#####"],
  ["#...#", "#...#", "#...#", "#####", "....#", "....#", "....#"],
  ["#####", "#....", "#....", "#####", "....#", "....#", "#####"],
  ["#####", "#....", "#....", "#####", "#...#", "#...#", "#####"],
  ["#####", "....#", "....#", "....#", "....#", "....#", "....#"],
  ["#####", "#...#", "#...#", "#####", "#...#", "#...#", "#####"],
  ["#####", "#...#", "#...#", "#####", "....#", "....#", "#####"],
];
export const DIGIT_SIZE = { width: 5, height: 7 };
export const MAX_PARTS = 9;

export const SCENE = { width: 760, height: 430 };
export const PIXEL = 12;
export const LEFT = 30;
export const PITCH = 72;
/** Where the rows of pictures begin, and their names. */
export const ROWS = [
  { top: 36, name: "The digits" },
  { top: 180, name: "Their parts" },
  { top: 324, name: "Put together again from the parts" },
] as const;
export const NAME_RISE = 16;

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "rounds",
    label: "Rounds",
    min: 0,
    max: 300,
    step: 10,
    start: "200",
    isUsed: ({ method }) => method === "factors",
  },
  { ...SEED_SETTING, isUsed: ({ method }) => method === "factors" },
];
