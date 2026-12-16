/** The item at `index`; throws a RangeError when the index is not a whole number inside the array. */
export const getRequiredItem = <T>(items: ArrayLike<T>, index: number): T => {
  if (!Number.isInteger(index) || index < 0 || index >= items.length) {
    throw new RangeError(`index ${index} is outside an array of ${items.length} items`);
  }
  // The bounds check above is what noUncheckedIndexedAccess asks for; the type can't see it.
  return items[index] as T;
};
