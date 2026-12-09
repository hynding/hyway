/** Uniformly random element, or null when the array is empty. */
export const getRandomItemFromArray = <T>(array: readonly T[], random: () => number = Math.random): T | null => {
  if (array.length === 0) {
    return null
  }
  return array[Math.min(array.length - 1, Math.floor(random() * array.length))]
}
