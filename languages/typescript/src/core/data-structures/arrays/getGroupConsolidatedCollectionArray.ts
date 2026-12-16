/** One pass over the arrays of one length. */
interface LengthPass<T> {
  collection: T[][];
  sameLength: readonly T[][];
  length: number;
}

/** True when two arrays hold the same items, in any order. */
const isSameSet = <T>(a: readonly T[], b: readonly T[]): boolean =>
  a.every((item) => b.includes(item)) && b.every((item) => a.includes(item));

/** `array` without any item of `removed`. */
const without = <T>(array: readonly T[], removed: readonly T[]): T[] =>
  array.filter((item) => !removed.includes(item));

/** Removes a single-item array's item from every other array. */
const removeSingle = <T>(collection: T[][], single: readonly T[]): void => {
  collection.forEach((array, index) => {
    if (array.length > 1 || array[0] !== single[0]) collection[index] = without(array, single);
  });
};

/** Removes `current`'s items from every array except `current` and `kept`. */
const removeFromOthers = <T>(collection: T[][], current: T[], kept: readonly T[][]): void => {
  collection.forEach((array, index) => {
    if (array !== current && !kept.includes(array)) collection[index] = without(array, current);
  });
};

/** Claims `current`'s items when as many arrays as it has items share them. */
const consolidateArray = <T>(pass: LengthPass<T>, current: T[], position: number): void => {
  const { collection, sameLength, length } = pass;
  const duplicates = sameLength.filter((array, j) => j !== position && isSameSet(array, current));
  if (current.length < 2) {
    removeSingle(collection, current);
    return;
  }
  if (duplicates.length > length - 1) {
    throw new Error(`Too many duplicates found for length ${length}: ${duplicates.length}`);
  }
  if (duplicates.length === length - 1) {
    removeFromOthers(collection, current, duplicates);
    return;
  }
  const subSets = collection.filter(
    (array) =>
      array.length < length && array.length > 1 && array.every((item) => current.includes(item)),
  );
  const covering = [...subSets, ...duplicates];
  if (covering.length !== current.length - 1) return;
  if (current.every((item) => covering.flat().includes(item))) {
    removeFromOthers(collection, current, covering);
  }
};

const toHash = (collection: readonly (readonly unknown[])[]): string =>
  collection.map((array) => array.join(",")).join("|");

/**
 * Narrows groups of candidate values: when a set of N values is shared by N groups, no other group
 * can hold them. Repeats until nothing changes.
 */
export const getGroupConsolidatedCollectionArray = <T>(collectionArray: T[][]): T[][] => {
  const collection = collectionArray.map((array) => [...array]);
  const lengths = collection.map((array) => array.length);
  const maxLength = Math.max(...lengths);
  for (let length = Math.min(...lengths); length <= maxLength; length++) {
    const pass = { collection, sameLength: collection.filter((a) => a.length === length), length };
    pass.sameLength.forEach((current, position) => {
      consolidateArray(pass, current, position);
    });
  }
  if (toHash(collectionArray) === toHash(collection)) return collection;
  try {
    return getGroupConsolidatedCollectionArray(collection);
  } catch {
    // A later pass that finds too many duplicates keeps this pass's result, as it always has.
    return collection;
  }
};
