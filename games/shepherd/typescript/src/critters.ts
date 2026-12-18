import { getMean, getRandomBoolean, getRequiredItem } from "hyway/core";
import {
  FEATURE_COUNT,
  HERD_MARGIN,
  MAX_DRAWS,
  MIN_HERD_DISTANCE,
  MIN_STRAY_DISTANCE,
  RIGHT_HERD_CHANCE,
} from "./constants.ts";
import type { Critter, Features, GameState, Pen, Rng } from "./types.ts";

const PENS: readonly Pen[] = ["left", "right"];

/** Straight-line distance between two looks. */
export function distance(a: Features, b: Features): number {
  return Math.hypot(...a.map((value, feature) => value - getRequiredItem(b, feature)));
}

/** Each feature drawn from `random` between `min` and `max`. */
function drawFeatures(min: number, max: number, random: Rng): Features {
  return Array.from({ length: FEATURE_COUNT }, () => min + random() * (max - min));
}

/** Draws until `isFarEnough` accepts, giving up after MAX_DRAWS and keeping the last draw. */
function drawUntil(draw: () => Features, isFarEnough: (features: Features) => boolean): Features {
  let features = draw();
  for (let tries = 1; tries < MAX_DRAWS && !isFarEnough(features); tries++) {
    features = draw();
  }
  return features;
}

/** The left and the right herd's looks, kept off the edges and at least MIN_HERD_DISTANCE apart. */
export function herdLooks(random: Rng): Features[] {
  const left = drawFeatures(HERD_MARGIN, 1 - HERD_MARGIN, random);
  const right = drawUntil(
    () => drawFeatures(HERD_MARGIN, 1 - HERD_MARGIN, random),
    (features) => distance(left, features) >= MIN_HERD_DISTANCE,
  );
  return [left, right];
}

/** The look of each pen's herd: the mean of its critters' features. */
export function penLooks(pens: readonly Critter[]): Features[] {
  return PENS.map((pen) => {
    const herd = pens.filter((critter) => critter.kind === pen);
    return Array.from({ length: FEATURE_COUNT }, (_, feature) =>
      getMean(herd.map((critter) => getRequiredItem(critter.features, feature))),
    );
  });
}

/** A critter of the pen's herd: each feature within `spread` of the herd's look, kept between 0 and 1. */
export function herdCritter(
  herd: { look: Features; pen: Pen },
  spread: number,
  random: Rng,
): Critter {
  const { look, pen } = herd;
  const features = look.map((value) =>
    Math.min(1, Math.max(0, value + (random() * 2 - 1) * spread)),
  );
  return { features, kind: pen };
}

/** A stray: any look at least MIN_STRAY_DISTANCE from both herds. */
export function strayCritter(looks: readonly Features[], random: Rng): Critter {
  const features = drawUntil(
    () => drawFeatures(0, 1, random),
    (drawn) => looks.every((look) => distance(look, drawn) >= MIN_STRAY_DISTANCE),
  );
  return { features, kind: "stray" };
}

/** The next critter to sort: a stray with the stray chance, else one of either herd. */
export function nextCritter(state: Pick<GameState, "herds" | "options">, random: Rng): Critter {
  if (getRandomBoolean(state.options.strayChance, random)) {
    return strayCritter(state.herds, random);
  }
  const index = getRandomBoolean(RIGHT_HERD_CHANCE, random) ? 1 : 0;
  const herd = { look: getRequiredItem(state.herds, index), pen: getRequiredItem(PENS, index) };
  return herdCritter(herd, state.options.spread, random);
}

/** The starting pens: `penSize` critters of the left herd, then as many of the right. */
export function startingPens(
  looks: readonly Features[],
  options: Required<Pick<GameState["options"], "penSize" | "spread">>,
  random: Rng,
): Critter[] {
  return PENS.flatMap((pen, index) =>
    Array.from({ length: options.penSize }, () =>
      herdCritter({ look: getRequiredItem(looks, index), pen }, options.spread, random),
    ),
  );
}
