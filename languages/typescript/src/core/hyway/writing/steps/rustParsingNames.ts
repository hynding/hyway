import type { HywayWrittenForm } from "./HywayWrittenForm.js";

/** What a scenario writes where a value may be nothing and is. */
const NOTHING = '"none"';
const ROWS = "parse_count_rows";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

const getWriterName = (form: Pick<HywayWrittenForm, "base" | "kind">): string =>
  `${toSnakeCase(form.base)}_${form.kind === "choice" ? "name" : "text"}`;

/** A text to split at: a `char` when it is one character, as Clippy asks. */
const getSplitter = (separator: string): string =>
  separator.length === 1 ? `'${separator}'` : `"${separator}"`;

/** How Rust's parsing module names its functions, and how step code calls them. */
export const rustParsingNames = {
  options: "parse_options",
  /** The function that reads rows of counts from one text. */
  rows: ROWS,
  /** The function that gives the message a creation is refused with. */
  refusal: "refusal_message",
  /** The function that reads a table of a choice's words. */
  getTableReaderName: (choice: string): string => `parse_${toSnakeCase(choice)}_table`,
  getSplitter,
  /** The function that reads one value of the type `base` from its text. */
  getReaderName: (base: string): string => `parse_${toSnakeCase(base)}`,
  /** The function that writes one value as a scenario writes it. */
  getWriterName,
  /** The value the text in `code` stands for. */
  getRead: (form: HywayWrittenForm, code: string): string => {
    if (form.kind === "rows") return `${ROWS}(&${code})`;
    const reader = `parse_${toSnakeCase(form.base)}`;
    if (!form.isList) return `${reader}(&${code})`;
    return `${code}.split(${getSplitter(form.separator)}).map(${reader}).collect::<Vec<_>>()`;
  },
  /** The value in `code` as a scenario writes it. */
  getWritten: (form: HywayWrittenForm, code: string): string => {
    const writer = getWriterName(form);
    if (form.isList) {
      const items = form.isCopied ? ".iter().copied()" : ".iter()";
      const joined = `${items}.map(${writer}).collect::<Vec<_>>().join("${form.separator}")`;
      return form.isOptional
        ? `${code}.map_or(${NOTHING}.to_string(), |found| found${joined})`
        : `${code}${joined}`;
    }
    return form.isOptional ? `${code}.map_or(${NOTHING}, ${writer})` : `${writer}(${code})`;
  },
} as const;
