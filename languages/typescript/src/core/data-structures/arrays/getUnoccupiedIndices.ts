/** Indices in [0, count) that are not in `occupied`, in ascending order. */
export const getUnoccupiedIndices = (count: number, occupied: Iterable<number>): number[] => {
  const taken = new Uint8Array(count);
  // Setting an index outside the array does nothing.
  for (const index of occupied) taken[index] = 1;
  const free: number[] = [];
  for (let index = 0; index < count; index++) {
    if (taken[index] === 0) free.push(index);
  }
  return free;
};
