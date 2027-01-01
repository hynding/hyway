import type { LabSetting } from "../../lab/LabSetting.ts";

/** What could go into the bag. */
export const THINGS = [
  { name: "tent", weight: 7, worth: 15 },
  { name: "stove", weight: 4, worth: 9 },
  { name: "rope", weight: 3, worth: 5 },
  { name: "book", weight: 2, worth: 3 },
  { name: "lamp", weight: 1, worth: 2.5 },
  { name: "water", weight: 5, worth: 12 },
  { name: "jacket", weight: 3, worth: 6 },
] as const;
export const MAX_ROOM = 20;

export const LEFT = 130;
export const TOP = 46;
export const CELL = { width: 30, height: 32 };
export const SCENE = {
  width: LEFT + (MAX_ROOM + 1) * CELL.width + CELL.width / 2,
  height: TOP + (THINGS.length + 1) * CELL.height + CELL.height / 2,
};

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "room",
    label: "The bag holds",
    min: 1,
    max: MAX_ROOM,
    step: 1,
    start: "14",
  },
];
