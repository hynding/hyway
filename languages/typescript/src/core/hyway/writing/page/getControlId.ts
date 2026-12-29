import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";

/** What a label has beside its words, such as an arrow. */
const SYMBOLS = /[^a-zA-Z0-9 ]/g;

/** The id of the element a page names by a label: `← Left pen` is `left-pen`. */
export const getControlId = (label: string): string =>
  toHyphenated(label.replace(SYMBOLS, "").trim());
