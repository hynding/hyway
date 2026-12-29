const LIST = "list of ";
const OPTIONAL = " or nothing";
const OPTIONAL_END = / or nothing$/;
const NUMBERS: ReadonlySet<string> = new Set(["count", "integer", "number"]);
const RULE = /^rule (?:of (.+) )?giving (.+)$/;
const SEPARATOR = ", ";

/**
 * How hyway's type names are built and taken apart: `list of x`, `x or nothing`, the numbers
 * and `rule of x, y giving z` (`rule giving z` when it is asked about nothing).
 */
export const typeNames = {
  nothing: "nothing",
  yesOrNo: "yes or no",
  number: "number",
  integer: "integer",
  count: "count",
  text: "text",
  toList: (type: string): string => `${LIST}${type}`,
  /** One word of the events called `events`, with what it carries as its fields. */
  toEvent: (events: string, word: string): string => `${word} ${events}`,
  isList: (type: string): boolean => type.startsWith(LIST),
  isOptional: (type: string): boolean => type.endsWith(OPTIONAL),
  isNumber: (type: string): type is "number" | "integer" | "count" => NUMBERS.has(type),
  isRule: (type: string): boolean => RULE.test(type),
  /** The types of what a rule is asked about, and the type of what it gives. */
  getRule: (type: string): { readonly taken: readonly string[]; readonly provides: string } => {
    const [, taken = "", provides = ""] = RULE.exec(type) ?? [];
    return { taken: taken === "" ? [] : taken.split(SEPARATOR), provides };
  },
  /** The type of a list's items; the type itself when it is not a list. */
  getItem: (type: string): string => (type.startsWith(LIST) ? type.slice(LIST.length) : type),
  /** The type without its `or nothing`. */
  getPresent: (type: string): string =>
    type.endsWith(OPTIONAL) ? type.slice(0, -OPTIONAL.length) : type,
  /** The type with `or nothing`, which a type that may already be nothing keeps as it is. */
  toOptional: (type: string): string => `${type.replace(OPTIONAL_END, "")}${OPTIONAL}`,
} as const;
