/**
 * A new array of `first` and then the first `length` of `items`, copied once; throws a RangeError
 * when `items` has fewer. Use it to put an item in front and drop the end in one go.
 */
export const getPrependedItems = <T>(first: T, items: ArrayLike<T>, length: number): T[] => {
  if (!Number.isInteger(length) || length < 0 || length > items.length) {
    throw new RangeError(`cannot take ${length} of ${items.length} items`);
  }
  // Made at its full size and filled in order: growing it, or spreading a slice, takes twice as long.
  const prepended = new Array<T>(length + 1);
  prepended[0] = first;
  for (let index = 0; index < length; index++) prepended[index + 1] = items[index] as T;
  return prepended;
};
