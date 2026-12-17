/**
 * A JSON value that is only read, so readonly arrays, frozen objects and `as const` literals fit
 * where a function never changes its input. Every `JsonValue` is also a `ReadonlyJsonValue`.
 */
export type ReadonlyJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly ReadonlyJsonValue[]
  | { readonly [key: string]: ReadonlyJsonValue };
