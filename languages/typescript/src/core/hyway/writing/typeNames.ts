const LIST = "list of ";
const OPTIONAL = " or nothing";
const OPTIONAL_END = / or nothing$/;
const NUMBERS: ReadonlySet<string> = new Set(["count", "integer", "number"]);

/** How hyway's type names are built and taken apart: `list of x`, `x or nothing`, the numbers. */
export const typeNames = {
  nothing: "nothing",
  yesOrNo: "yes or no",
  number: "number",
  integer: "integer",
  count: "count",
  toList: (type: string): string => `${LIST}${type}`,
  isList: (type: string): boolean => type.startsWith(LIST),
  isOptional: (type: string): boolean => type.endsWith(OPTIONAL),
  isNumber: (type: string): boolean => NUMBERS.has(type),
  /** The type of a list's items; the type itself when it is not a list. */
  getItem: (type: string): string => (type.startsWith(LIST) ? type.slice(LIST.length) : type),
  /** The type without its `or nothing`. */
  getPresent: (type: string): string =>
    type.endsWith(OPTIONAL) ? type.slice(0, -OPTIONAL.length) : type,
  /** The type with `or nothing`, which a type that may already be nothing keeps as it is. */
  toOptional: (type: string): string => `${type.replace(OPTIONAL_END, "")}${OPTIONAL}`,
} as const;
