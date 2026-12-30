/**
 * How pictures move by themselves, the same on every board. Times are in milliseconds, lengths in
 * cells, turns in degrees, and sizes are shares of the picture's own.
 */
export const SPRITE_MOTION = {
  slidingMs: 180,
  nudgingMs: 280,
  /** How far towards the other place a nudge goes, as a share of the way. */
  nudgingShare: 0.35,
  /** A fall takes this long over one cell, and with the square root of more, as gravity has it. */
  fallingMs: 150,
  /** The share of a fall after which it bounces, and how high, as a share of the way. */
  fallingSplit: 0.8,
  fallingBounce: 0.08,
  burstingMs: 380,
  /** The share of a burst that swells, how large that gets and how far the rest turns. */
  burstingSplit: 0.35,
  burstingScale: 1.22,
  burstingTurn: 46,
  blowingUpMs: 240,
  blowingUpScale: 1.45,
  blowingUpTurn: 80,
  freezingMs: 520,
  freezingScale: 0.9,
  freezingTurn: 7,
  /** How far a picture shakes while it freezes, and how often. */
  freezingShake: 0.07,
  freezingShakes: 7.5,
  floatingUpMs: 380,
  floatingUpCells: 0.7,
  ripplingMs: 240,
  fadingInMs: 150,
  /** One breath, how much larger it makes a picture and how far down that goes. */
  breathingMs: 2200,
  breathingScale: 0.035,
  breathingCells: 0.025,
  /** How wide a picture flares as it goes, and in which colour. */
  flareCells: 0.4,
  flareColour: "#fff6c2",
  /** How much darker a picture is once it is grey. */
  greyDimming: 0.35,
} as const;
