const LINE_SLOPE = 0.8;
const LINE_START = 0.1;
const WAVE_SPEED = 4;
const STAIR_COUNT = 2;

/** The curves that samples can lie along. */
export const CURVES: Readonly<Record<string, (x: number) => number>> = {
  line: (x) => LINE_START + LINE_SLOPE * x,
  wave: (x) => Math.sin(WAVE_SPEED * x),
  stairs: (x) => Math.floor(x * STAIR_COUNT) / STAIR_COUNT + 1 / (2 * STAIR_COUNT),
};
