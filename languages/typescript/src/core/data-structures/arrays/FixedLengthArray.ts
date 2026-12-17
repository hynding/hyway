/** A tuple of `N` items of type `T`; `N` must be a literal number type. */
export type FixedLengthArray<
  T,
  N extends number,
  Items extends T[] = [],
> = Items["length"] extends N ? Items : FixedLengthArray<T, N, [T, ...Items]>;
