export const getRandomInteger = (
  minOrMax: number = 0,
  maxOrMin: number = 0,
  random: () => number = Math.random,
): number => {
  const min = Math.min(maxOrMin, minOrMax);
  const max = Math.max(maxOrMin, minOrMax);
  return Math.floor(random() * (max - min + 1)) + min;
};
