import { getRandomNumber } from "../random/getRandomNumber.js";
import { getVectorLength } from "./getVectorLength.js";
import type { Vector } from "./Vector.js";

/** One draw in five misses the circle, so this many misses in a row do not happen by chance. */
const MAX_DRAWS = 32;

/**
 * A random vector at most `maxLength` long, every place in that circle as likely as any other. It
 * draws an x and a y in the square around the circle until they lie in it, since working one out
 * from an angle gives other last digits in other languages. A random that only ever misses gives
 * 0,0.
 */
export const getRandomVector = (maxLength: number, random: () => number): Vector => {
  for (let draw = 0; draw < MAX_DRAWS; draw++) {
    const x = getRandomNumber(-maxLength, maxLength, random);
    const vector = { x, y: getRandomNumber(-maxLength, maxLength, random) };
    if (getVectorLength(vector) <= maxLength) return vector;
  }
  return { x: 0, y: 0 };
};
