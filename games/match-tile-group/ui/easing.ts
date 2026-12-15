/** Easing curves: progress in [0, 1] to eased progress. */

export const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2;

export const easeInQuad = (t: number): number => t * t;

export const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t);

const BOUNCE_SPLIT = 0.8;
const BOUNCE_HEIGHT = 0.08;

/** Accelerates like a fall, then rebounds a little and settles: the landing of a dropped tile. */
export const easeFallAndBounce = (t: number): number => {
  if (t < BOUNCE_SPLIT) return easeInQuad(t / BOUNCE_SPLIT);
  return 1 - BOUNCE_HEIGHT * Math.sin((Math.PI * (t - BOUNCE_SPLIT)) / (1 - BOUNCE_SPLIT));
};
