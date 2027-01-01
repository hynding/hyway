import { getRandomNormal, getRandomNumber, getRequiredItem } from "hyway/core";
import { CLOUDS, CORNERS, MOONS, RINGS, STRETCHED } from "./constants.ts";

/** How samples of two features lie. */
interface SamplePattern {
  readonly label: string;
  readonly labelCount: number;
  /** A sample of a label, numbered from 0. */
  readonly getSample: (label: number, random: () => number) => readonly [number, number];
}

const getStrayed = (
  [x, y]: readonly [number, number],
  stray: number,
  random: () => number,
): [number, number] => [getRandomNormal(x, stray, random), getRandomNormal(y, stray, random)];

/** The patterns that samples can lie in. */
export const SAMPLE_PATTERNS = {
  clouds: {
    label: "Three clouds",
    labelCount: CLOUDS.middles.length,
    getSample: (label, random) =>
      getStrayed(getRequiredItem(CLOUDS.middles, label), CLOUDS.stray, random),
  },
  moons: {
    label: "Two moons",
    labelCount: 2,
    getSample: (label, random) => {
      const side = label === 0 ? 1 : -1;
      const angle = getRandomNumber(0, Math.PI, random);
      const x = side * (MOONS.radius * Math.cos(angle) - MOONS.shiftAcross);
      const y = side * (MOONS.radius * Math.sin(angle) - MOONS.shiftUp);
      return getStrayed([x, y], MOONS.stray, random);
    },
  },
  rings: {
    label: "Ring in a ring",
    labelCount: RINGS.radii.length,
    getSample: (label, random) => {
      const angle = getRandomNumber(0, 2 * Math.PI, random);
      const radius = getRequiredItem(RINGS.radii, label);
      return getStrayed([radius * Math.cos(angle), radius * Math.sin(angle)], RINGS.stray, random);
    },
  },
  corners: {
    label: "Opposite corners",
    labelCount: 2,
    getSample: (label, random) => {
      const x = getRandomNumber(CORNERS.gap, CORNERS.reach, random);
      const y = getRandomNumber(CORNERS.gap, CORNERS.reach, random);
      const side = random() < 1 / 2 ? 1 : -1;
      return [side * x, label === 0 ? side * y : -side * y];
    },
  },
  stretched: {
    label: "Three leaning stripes",
    labelCount: STRETCHED.middles.length,
    getSample: (label, random) => {
      const along = getRandomNumber(-STRETCHED.length, STRETCHED.length, random);
      const x = getRequiredItem(STRETCHED.middles, label) + STRETCHED.lean * along;
      return getStrayed([x, along], STRETCHED.stray, random);
    },
  },
} as const satisfies Readonly<Record<string, SamplePattern>>;
