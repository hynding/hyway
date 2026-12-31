import type { GridPoint } from "../../core/index.js";
import { getMotionMs } from "./getMotionMs.js";
import type { MotionLook } from "./MotionLook.js";
import { SPRITE_MOTION } from "./SPRITE_MOTION.js";
import type { SpriteMotion } from "./SpriteMotion.js";

const STILL: MotionLook = {
  shift: { x: 0, y: 0 },
  scale: 1,
  turn: 0,
  opacity: 1,
  grey: 0,
  flare: 0,
};
const FULL_TURN = 2 * Math.PI;

/** What scatters pictures over a few steps by their cell, so that neighbours are out of step. */
const BREATH_SCATTER = { x: 7, y: 13, steps: 17 };
const TILT_SCATTER = { x: 5, y: 3, steps: 5 };

/** The step of a cell, from 0 up to `steps`; one left of the board or above it has one too. */
const getStep = ({ x, y }: GridPoint, scatter: typeof BREATH_SCATTER): number => {
  const { steps } = scatter;
  const step = (x * scatter.x + y * scatter.y) % steps;
  return step < 0 ? step + steps : step;
};

/** How far and which way the picture of a cell tilts, from -1 to 1. */
const getTilt = (at: GridPoint): number => {
  const middle = (TILT_SCATTER.steps - 1) / 2;
  return (getStep(at, TILT_SCATTER) - middle) / middle;
};

/** A share of the way from one place to another. */
const getShift = (from: GridPoint, to: GridPoint, share: number): GridPoint => ({
  x: (to.x - from.x) * share,
  y: (to.y - from.y) * share,
});

/** How much of a fall is still to go: it speeds up, then bounces off its end once. */
const getFallLeft = (share: number): number => {
  const { fallingSplit: split, fallingBounce: bounce } = SPRITE_MOTION;
  if (share < split) return 1 - (share / split) ** 2;
  return bounce * Math.sin((Math.PI * (share - split)) / (1 - split));
};

const getBurst = (share: number): MotionLook => {
  const { burstingSplit: split, burstingScale, burstingTurn } = SPRITE_MOTION;
  if (share < split) {
    const swell = share / split;
    return { ...STILL, scale: 1 + (burstingScale - 1) * swell, flare: swell };
  }
  const left = (1 - share) / (1 - split);
  return {
    ...STILL,
    scale: burstingScale * left,
    turn: burstingTurn * (1 - left),
    opacity: left,
    flare: left,
  };
};

const getBlast = (at: GridPoint, share: number): MotionLook => {
  if (share === 0) return STILL;
  const left = 1 - share ** 2;
  const way = getTilt(at) < 0 ? -1 : 1;
  return {
    ...STILL,
    scale: 1 + (SPRITE_MOTION.blowingUpScale - 1) * share,
    turn: SPRITE_MOTION.blowingUpTurn * share * way,
    opacity: left,
    flare: left,
  };
};

const getFrost = (at: GridPoint, share: number): MotionLook => {
  const { freezingShake, freezingShakes, freezingScale, freezingTurn } = SPRITE_MOTION;
  const shake = freezingShake * (1 - share) * Math.sin(FULL_TURN * freezingShakes * share);
  return {
    ...STILL,
    shift: { x: shake, y: 0 },
    scale: 1 - (1 - freezingScale) * share,
    turn: freezingTurn * getTilt(at) * share,
    grey: share,
  };
};

const getBreath = (at: GridPoint, elapsed: number): MotionLook => {
  const { breathingMs, breathingScale, breathingCells } = SPRITE_MOTION;
  const step = getStep(at, BREATH_SCATTER) / BREATH_SCATTER.steps;
  const wave = Math.sin(FULL_TURN * (elapsed / breathingMs + step));
  return { ...STILL, shift: { x: 0, y: breathingCells * wave }, scale: 1 + breathingScale * wave };
};

/** What the motions that go nowhere make of a picture, each a share of the way through. */
const LOOKS = {
  bursting: (_, share) => getBurst(share),
  blowingUp: getBlast,
  freezing: getFrost,
  floatingUp: (_, share) => {
    const shift = { x: 0, y: -SPRITE_MOTION.floatingUpCells * share };
    return { ...STILL, shift, opacity: 1 - share ** 2 };
  },
  rippling: (_, share) => ({ ...STILL, scale: 1 - (1 - share) ** 2, opacity: 1 - share }),
  fadingIn: (_, share) => ({ ...STILL, opacity: share }),
} satisfies Partial<Record<SpriteMotion["kind"], (at: GridPoint, share: number) => MotionLook>>;

/** A look whose picture is as far from its place as on a board whose lengths count `reach` cells. */
const getReaching = (look: MotionLook, reach: number): MotionLook =>
  reach === 1 ? look : { ...look, shift: { x: look.shift.x * reach, y: look.shift.y * reach } };

/**
 * What a motion makes of the picture `at` a cell `elapsed` milliseconds after its scene was first
 * shown. Before it begins and after it ends the picture stays as the motion starts and ends. One
 * that goes nowhere moves the picture by its own lengths, each of `reach` cells.
 */
export function getMotionLook(
  motion: SpriteMotion,
  { at, reach }: { readonly at: GridPoint; readonly reach: number },
  elapsed: number,
): MotionLook {
  if (motion.kind === "breathing") return getReaching(getBreath(at, elapsed), reach);
  const running = (elapsed - (motion.after ?? 0)) / getMotionMs(motion, at);
  const share = Math.min(Math.max(running, 0), 1);
  if ("from" in motion) {
    return { ...STILL, shift: getShift(at, motion.from, getFallLeft(share)) };
  }
  if (!("to" in motion)) return getReaching(LOOKS[motion.kind](at, share), reach);
  const way =
    motion.kind === "sliding"
      ? (1 - Math.cos(Math.PI * share)) / 2
      : SPRITE_MOTION.nudgingShare * Math.sin(Math.PI * share);
  return { ...STILL, shift: getShift(at, motion.to, way) };
}
