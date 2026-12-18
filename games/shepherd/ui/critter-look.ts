import { getRequiredItems } from "hyway/core";

/** Hues run from red (0) round to purple; stopping short of 360 keeps both ends apart. */
const MAX_HUE = 300;
const MIN_RADIUS_SHARE = 0.45;
const MAX_SPOTS = 6;
const FEATURE_COUNT = 3;
/** Spots sit on a ring at this share of the critter's radius. */
export const SPOT_RING = 0.55;
/** A spot's radius as a share of the critter's radius. */
export const SPOT_SIZE = 0.16;

/** How a critter is drawn: its radius as a share of its cell, its colour and its spots. */
export interface CritterLook {
  radiusShare: number;
  colour: string;
  spotColour: string;
  /** Each spot's position as a fraction of the critter's radius from its centre. */
  spots: { x: number; y: number }[];
}

/** The look of a critter with these size, hue and spots features. */
export function getCritterLook(features: readonly number[]): CritterLook {
  const [size, hue, spots] = getRequiredItems(features, 0, FEATURE_COUNT);
  const spotCount = Math.round(spots * MAX_SPOTS);
  return {
    radiusShare: MIN_RADIUS_SHARE + (1 - MIN_RADIUS_SHARE) * size,
    colour: `hsl(${Math.round(hue * MAX_HUE)} 70% 60%)`,
    spotColour: `hsl(${Math.round(hue * MAX_HUE)} 60% 25%)`,
    spots: Array.from({ length: spotCount }, (_, index) => {
      const angle = (2 * Math.PI * index) / spotCount;
      return { x: Math.cos(angle) * SPOT_RING, y: Math.sin(angle) * SPOT_RING };
    }),
  };
}
