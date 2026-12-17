/** Nested keys built from split words; each word ends in an end key holding an end value. */
export interface StringTree {
  [key: string]: StringTree | boolean | number | string;
}
