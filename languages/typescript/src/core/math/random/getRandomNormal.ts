/**
 * A random number from the bell curve (normal distribution) around `mean`; two of three are less
 * than `deviation` away from it. Draws two random numbers (Box–Muller).
 */
export const getRandomNormal = (
  mean = 0,
  deviation = 1,
  random: () => number = Math.random,
): number => {
  const length = Math.sqrt(2 * -Math.log(1 - random()));
  return mean + deviation * length * Math.cos(2 * Math.PI * random());
};
