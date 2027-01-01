import type { LabSetting } from "../../lab/LabSetting.ts";

export const SCENE = { width: 640, height: 440 };
export const REGION_RADIUS = 34;
export const CHIP_RADIUS = 7;
export const CHIP_PITCH = 18;
export const COLOUR_NAMES = ["blue", "orange", "green", "yellow"];

/** The states of Australia and where they are in the scene. */
export const REGIONS = [
  { name: "Western Australia", short: "WA", x: 110, y: 200 },
  { name: "Northern Territory", short: "NT", x: 270, y: 110 },
  { name: "South Australia", short: "SA", x: 300, y: 250 },
  { name: "Queensland", short: "Q", x: 440, y: 120 },
  { name: "New South Wales", short: "NSW", x: 480, y: 260 },
  { name: "Victoria", short: "V", x: 420, y: 370 },
  { name: "Tasmania", short: "T", x: 560, y: 390 },
] as const;

/** Which of them share a border, by their places. */
export const BORDERS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [2, 5],
  [3, 4],
  [4, 5],
];

export const SETTINGS: readonly LabSetting[] = [
  { kind: "range", id: "colours", label: "Colours", min: 1, max: 4, step: 1, start: "3" },
];

/** The states that a proof is looked for on: three that all share borders. */
export const PROOF_REGION_COUNT = 3;
/** A proof with more colours than this would take too long to find. */
export const MAX_PROOF_COLOURS = 2;
