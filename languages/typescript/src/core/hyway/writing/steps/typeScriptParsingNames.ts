import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayWrittenForm } from "./HywayWrittenForm.js";

/** What a scenario writes where a value may be nothing and is. */
const NOTHING = '"none"';
const ROWS = "parseCountRows";

/** A number is read and written by TypeScript's own functions, which pass over spaces around it. */
const NUMBERS = { reader: "Number", writer: "String" };

const getWriterName = ({ base, kind }: Pick<HywayWrittenForm, "base" | "kind">): string =>
  kind === "number" ? NUMBERS.writer : `${toCamelCase(base)}${kind === "choice" ? "Name" : "Text"}`;

/** How TypeScript's parsing module names its functions, and how step code calls them. */
export const typeScriptParsingNames = {
  options: "parseOptions",
  /** The function that reads rows of counts from one text. */
  rows: ROWS,
  /** The function that reads a table of a choice's words. */
  getTableReaderName: (choice: string): string => `parse${toPascalCase(choice)}Table`,
  /** The function that reads one value of the type `base` from its text. */
  getReaderName: (base: string): string => `parse${toPascalCase(base)}`,
  /** The function that writes one value as a scenario writes it. */
  getWriterName,
  /** The value the text in `code` stands for. */
  getRead: (form: HywayWrittenForm, code: string): string => {
    if (form.kind === "rows") return `${ROWS}(${code})`;
    const reader = form.kind === "number" ? NUMBERS.reader : `parse${toPascalCase(form.base)}`;
    return form.isList ? `${code}.split("${form.separator}").map(${reader})` : `${reader}(${code})`;
  },
  /** The value in `code` as a scenario writes it. */
  getWritten: (form: HywayWrittenForm, code: string): string => {
    const writer = getWriterName(form);
    if (form.isList) {
      const joined = `.map(${writer}).join("${form.separator}")`;
      return form.isOptional ? `${code}?${joined} ?? ${NOTHING}` : `${code}${joined}`;
    }
    return form.isOptional
      ? `${code} === null ? ${NOTHING} : ${writer}(${code})`
      : `${writer}(${code})`;
  },
} as const;
