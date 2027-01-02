/** A whole number type: whether it is signed, and its width in bits or `size`. */
const WHOLE = /^([iu])(\d+|size)$/;
/** A number type with a fractional part. */
const FRACTIONAL = /^f\d+$/;
/** The widest whole numbers, by sign, that every one of has its own number with a fraction. */
const EXACT: Readonly<Record<string, string>> = { i: "i32", u: "u32" };
const EXACT_BITS = 32;

const isWhole = (type: string): boolean => WHOLE.test(type);

const isFractional = (type: string): boolean => FRACTIONAL.test(type);

const getWholeParts = (type: string): { sign: string; bits: number } => {
  const [, sign = "", bits = ""] = WHOLE.exec(type) ?? [];
  return { sign, bits: Number(bits) };
};

/** Whether every `from` is a `to`, so that `to::from` turns one into the other. */
const isLossless = (from: string, to: string): boolean => {
  const source = getWholeParts(from);
  // A width of `size` is not a number, so it is neither wider nor narrower than any other.
  if (isFractional(to)) return source.bits <= EXACT_BITS;
  const target = getWholeParts(to);
  return source.bits < target.bits && (source.sign === target.sign || source.sign === "u");
};

const getChecked = (value: string, to: string): string =>
  `${to}::try_from(${value}).expect("the number fits in ${to.startsWith("i") ? "an" : "a"} ${to}")`;

/** What the names of Rust's number types say of them, and how a number of one becomes another. */
export const rustNumberTypes = {
  isWhole,
  isFractional,

  /**
   * The type two numbers are worked or compared in: one with a fraction where either has one, and
   * otherwise the first, or the second where the first is not known.
   */
  getShared: (first: string, second: string): string =>
    first === "" || (isFractional(second) && !isFractional(first)) ? second : first,

  /**
   * `value`, a `from`, as a `to`: with `from` where every value fits and `try_from` where one
   * might not, by way of 32 bits where a whole number of more gets a fraction. Unchanged when
   * either type is not known or they are the same. Throws a RangeError for a number with a
   * fraction as a whole one, since nothing says how to round it.
   */
  getConverted(value: string, from: string, to: string): string {
    if (from === "" || to === "" || from === to) return value;
    if (!isWhole(from)) throw new RangeError(`hyway cannot turn ${from} into ${to} in rust yet`);
    if (isLossless(from, to)) return `${to}::from(${value})`;
    if (!isFractional(to)) return getChecked(value, to);
    return `${to}::from(${getChecked(value, EXACT[getWholeParts(from).sign] ?? "")})`;
  },
};
