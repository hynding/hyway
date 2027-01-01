import type { LabSetting } from "../../lab/LabSetting.ts";

export const ITEMS = ["bread", "butter", "jam", "milk", "coffee", "sugar", "beer", "crisps"];

/** What was bought together: the items of each basket, by their place among the items. */
export const BASKETS: readonly (readonly number[])[] = [
  [0, 1, 2],
  [0, 1, 3],
  [3, 4, 5],
  [0, 1, 2, 4],
  [6, 7],
  [0, 3],
  [4, 5],
  [0, 1, 2, 3],
  [6, 7, 0],
  [3, 4, 5, 0, 1],
  [2, 0, 1],
  [6, 7, 5],
  [4, 3],
  [0, 1, 4, 5],
  [7, 3],
  [0, 2],
];

export const CELL = 34;
export const LEFT = 90;
export const TOP = 40;
export const SCENE = {
  width: LEFT + BASKETS.length * CELL + CELL / 2,
  height: TOP + ITEMS.length * CELL + CELL / 2,
};

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "support",
    label: "In % of baskets at least",
    min: 10,
    max: 60,
    step: 5,
    start: "20",
  },
  {
    kind: "range",
    id: "confidence",
    label: "Holds in % of cases at least",
    min: 50,
    max: 100,
    step: 5,
    start: "75",
  },
  { kind: "drawn", id: "changed", pattern: /^[\d ]*$/u, start: "" },
];
