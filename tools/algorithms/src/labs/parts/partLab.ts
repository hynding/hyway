import { getMean, type Matrix } from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getDrawnCells } from "../../lab/getDrawnCells.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import {
  DIGIT_SIZE,
  DIGITS,
  LEFT,
  MAX_PARTS,
  NAME_RISE,
  PITCH,
  PIXEL,
  ROWS,
  SCENE,
  SETTINGS,
} from "./constants.ts";
import { PART_METHODS } from "./PART_METHODS.ts";

const ERROR_DIGITS = 4;

/** A row of numbers per digit: 1 for ink and 0 for none. */
const PICTURES: Matrix = DIGITS.map((rows) =>
  getDrawnCells(rows).map((pixel) => (pixel === "#" ? 1 : 0)),
);

/** A picture in the colour of ink, what is below nothing in another. 1 is the strongest. */
const getPictureMarks = (
  picture: readonly number[],
  corner: { readonly x: number; readonly y: number },
): Mark[] =>
  picture.map((value, pixel) => ({
    kind: "cell",
    x: corner.x + (pixel % DIGIT_SIZE.width) * PIXEL,
    y: corner.y + Math.floor(pixel / DIGIT_SIZE.width) * PIXEL,
    width: PIXEL,
    height: PIXEL,
    tone: value < 0 ? "second" : "first",
    strength: Math.min(Math.abs(value), 1),
  }));

const getFrameMark = ({ x, y }: { readonly x: number; readonly y: number }): Mark => {
  const right = x + DIGIT_SIZE.width * PIXEL;
  const bottom = y + DIGIT_SIZE.height * PIXEL;
  const corners = [
    [x, y],
    [right, y],
    [right, bottom],
    [x, bottom],
    [x, y],
  ] as const;
  return {
    kind: "line",
    tone: "faint",
    points: corners.map(([left, top]) => ({ x: left, y: top })),
  };
};

/** A row of pictures under its name. */
const getRowMarks = (pictures: Matrix, { top, name }: (typeof ROWS)[number]): Mark[] => [
  { kind: "text", x: LEFT, y: top - NAME_RISE, text: name, tone: "muted", anchor: "start" },
  ...pictures.flatMap((picture, index) => {
    const corner = { x: LEFT + index * PITCH, y: top };
    return [...getPictureMarks(picture, corner), getFrameMark(corner)];
  }),
];

/** Parts made as strong as they can be drawn: what each is worth is told by the rebuilt digits. */
const getStretched = (parts: Matrix): Matrix =>
  parts.map((part) => {
    const strongest = Math.max(...part.map(Math.abs));
    return part.map((value) => (strongest === 0 ? 0 : value / strongest));
  });

const getError = (rebuilt: Matrix): number =>
  getMean(
    rebuilt.flatMap((row, digit) =>
      row.map((value, pixel) => (value - (PICTURES[digit]?.[pixel] ?? 0)) ** 2),
    ),
  );

const getRun = (values: LabValues): LabRun => {
  const { getFound, note } = getMethod(PART_METHODS, values);
  const getParts = createStepMemory((partCount) => getFound(PICTURES, partCount, values));
  return {
    stepName: "parts",
    firstStep: 1,
    lastStep: MAX_PARTS,
    getFrame: (step) => {
      const { parts, rebuilt } = getParts(step);
      const [digitRow, partRow, rebuiltRow] = ROWS;
      const held = step * (DIGITS.length + DIGIT_SIZE.width * DIGIT_SIZE.height);
      return {
        note,
        marks: [
          ...getRowMarks(PICTURES, digitRow),
          ...getRowMarks(getStretched(parts), partRow),
          ...getRowMarks(rebuilt, rebuiltRow),
        ],
        facts: [
          ["Squared error of a pixel", getReadableNumber(getError(rebuilt), ERROR_DIGITS)],
          ["Numbers kept", held.toString()],
          ["Pixels in the digits", PICTURES.flat().length.toString()],
        ],
      };
    },
  };
};

/** Takes pictures apart into few parts they share. */
export const partLab: Lab = {
  id: "parts",
  title: "Take apart",
  section: "Machine learning",
  summary:
    "Ten digits, each of 35 pixels. How few parts do they need, and what do the parts look like? Each step allows one part more.",
  size: SCENE,
  settings: [getMethodSetting(PART_METHODS, "factors"), ...SETTINGS],
  getSources: (values) => getMethod(PART_METHODS, values).sources,
  getRun,
};
