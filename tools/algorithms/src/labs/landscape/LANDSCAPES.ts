import { SHAPES } from "./constants.ts";

/** What each landscape costs at a point. None costs less than nothing anywhere. */
export const LANDSCAPES: Readonly<Record<string, (point: readonly number[]) => number>> = {
  bowl: ([x = 0, y = 0]) => x ** 2 + SHAPES.bowlSteepness * y ** 2,
  // Rosenbrock's function, drawn together so that its bend fits: lowest at 1, 1.
  valley: ([x = 0, y = 0]) => (1 - x) ** 2 + SHAPES.valleyDepth * (y - (x ** 2 + 1) / 2) ** 2,
  // Rastrigin's function: a bowl with a dip every two steps, the lowest at 0, 0.
  dips: ([x = 0, y = 0]) =>
    [x, y].reduce((sum, value) => {
      const wave = Math.cos((2 * Math.PI * value) / SHAPES.dipSpacing);
      return sum + value ** 2 + SHAPES.dipDepth * (1 - wave);
    }, 0),
};
