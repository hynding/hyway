/** Starts at `start`, moves by `step` per count, and never passes `limit` (works for both rising and falling ramps). */
export const getRampedNumber = (
  start: number,
  limit: number,
  step: number,
  count: number,
  // eslint-disable-next-line @typescript-eslint/max-params -- shares its signature with ramped_number in hyway-core; an options object is a breaking change in both languages
): number => {
  const value = start + step * count;
  return step < 0 ? Math.max(limit, value) : Math.min(limit, value);
};
