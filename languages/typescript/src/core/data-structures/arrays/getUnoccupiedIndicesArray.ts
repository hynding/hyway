/** Indices in [0, count) that are not in `occupied`, in ascending order. */
export const getUnoccupiedIndicesArray = (count: number, occupied: Iterable<number>): number[] => {
  const taken = new Set(occupied)
  const free: number[] = []
  for (let i = 0; i < count; i++) {
    if (!taken.has(i)) {
      free.push(i)
    }
  }
  return free
}
