/** Where a random stretch of `count` items starts and ends, both included, with two random numbers. */
export const getStretch = (count: number, random: () => number): [number, number] => {
  const getPlace = (): number => Math.min(Math.floor(random() * count), count - 1);
  const first = getPlace();
  const second = getPlace();
  return [Math.min(first, second), Math.max(first, second)];
};
