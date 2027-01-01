import {
  type Factor,
  type FactorGraph,
  getBeliefs,
  getGridPoints,
  getRequiredItem,
} from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getDrawnCells } from "../../lab/getDrawnCells.ts";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getToggledText } from "../../lab/getToggledText.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { GAP, GRID, NAME_HEIGHT, PICTURE, PIXEL, ROUNDS, SCENE, SETTINGS } from "./constants.ts";

const PERCENT = 100;
/** Pixels are taken to be flipped at least this often, so that none is beyond doubt. */
const LEAST_FLIPS = 0.02;

/** 1 for ink and 0 for none, row by row. */
const TRUE_PIXELS = getDrawnCells(PICTURE).map((pixel) => (pixel === "#" ? 1 : 0));

/** The picture as it arrives: some pixels flipped by chance, and some by hand. */
const getSeenPixels = (values: LabValues): number[] => {
  const random = getValuesRandom(values);
  const share = getNumberValue(values, "flips") / PERCENT;
  const changed = new Set(getListedNumbers(values.changed));
  return TRUE_PIXELS.map((pixel, place) => {
    const isFlipped = random() < share;
    return isFlipped === changed.has(place) ? pixel : 1 - pixel;
  });
};

/** What is known of the picture: each pixel is likely as it was seen, and likely like its neighbours. */
const getGraph = (seen: readonly number[], values: LabValues): FactorGraph => {
  const flips = Math.max(getNumberValue(values, "flips") / PERCENT, LEAST_FLIPS);
  const bond = getNumberValue(values, "bond");
  const sights = seen.map((pixel, place): Factor => ({
    variables: [place],
    weights: pixel === 1 ? [flips, 1 - flips] : [1 - flips, flips],
  }));
  const bonds = getGridPoints(GRID).flatMap(({ x, y }): Factor[] => {
    const place = y * GRID.width + x;
    const neighbours = [
      ...(x + 1 < GRID.width ? [place + 1] : []),
      ...(y + 1 < GRID.height ? [place + GRID.width] : []),
    ];
    return neighbours.map((other) => ({ variables: [place, other], weights: [bond, 1, 1, bond] }));
  });
  return { stateCounts: seen.map(() => 2), factors: [...sights, ...bonds] };
};

const getPictureMarks = (pixels: readonly number[], left: number, name: string): Mark[] => [
  {
    kind: "text",
    x: left + (GRID.width * PIXEL) / 2,
    y: NAME_HEIGHT / 2,
    text: name,
    tone: "muted",
  },
  ...pixels.map((ink, place): Mark => ({
    kind: "cell",
    x: left + (place % GRID.width) * PIXEL,
    y: NAME_HEIGHT + Math.floor(place / GRID.width) * PIXEL,
    width: PIXEL,
    height: PIXEL,
    tone: "first",
    strength: ink,
  })),
];

/** How many pixels differ from the picture as it was. */
const getWrongCount = (pixels: readonly number[]): string =>
  pixels.filter((ink, place) => Math.round(ink) !== TRUE_PIXELS[place]).length.toString();

const getRun = (values: LabValues): LabRun => {
  const seen = getSeenPixels(values);
  const graph = getGraph(seen, values);
  const getInk = createStepMemory((maxRounds) =>
    getBeliefs(graph, { maxRounds }).probabilities.map((chances) => getRequiredItem(chances, 1)),
  );
  return {
    stepName: "round",
    firstStep: 1,
    lastStep: ROUNDS,
    getFrame: (step) => {
      const ink = getInk(step);
      return {
        note: "Each round, every pixel tells its neighbours what it takes them to be, from what it was seen as and what the others have told it. The darker, the surer it is ink.",
        marks: [
          ...getPictureMarks(seen, 0, "As it arrived"),
          ...getPictureMarks(ink, GRID.width * PIXEL + GAP, "As it is believed to be"),
        ],
        facts: [
          ["Pixels wrong as it arrived", getWrongCount(seen)],
          ["Pixels wrong now", getWrongCount(ink)],
          ["Pixels", seen.length.toString()],
        ],
      };
    },
  };
};

/** Cleans a picture by what its pixels tell each other. */
export const pictureLab: Lab = {
  id: "picture",
  title: "Clean a picture",
  section: "Statistics and inference",
  summary:
    "A picture that lost some pixels on the way. Belief propagation works out how likely each pixel is ink, knowing only that neighbours are mostly alike.",
  size: SCENE,
  settings: SETTINGS,
  pressing: {
    hint: "Press the left picture to flip a pixel.",
    reach: PIXEL,
    getPressed: (values, { x, y }) => {
      const column = Math.floor(x / PIXEL);
      const row = Math.floor((y - NAME_HEIGHT) / PIXEL);
      if (column >= GRID.width || row < 0 || row >= GRID.height) return values;
      const name = (row * GRID.width + column).toString();
      return { ...values, changed: getToggledText(values.changed ?? "", name) };
    },
  },
  getSources: () => ["inference/factor-graphs/getBeliefs"],
  getRun,
};
