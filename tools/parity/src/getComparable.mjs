/** Digits both languages agree on: V8 and Rust may round the last one of a logarithm differently. */
const SHARED_DIGITS = 12;

/** A value as text to compare, its fractions cut to the digits both languages agree on. */
export const getComparable = (value) =>
  JSON.stringify(value, (_, part) =>
    typeof part === "number" && !Number.isInteger(part)
      ? Number(part.toPrecision(SHARED_DIGITS))
      : part,
  );
