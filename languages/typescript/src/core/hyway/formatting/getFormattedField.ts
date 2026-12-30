import { getCaptures } from "../parsing/getCaptures.js";
import type { HywayLine } from "./HywayLine.js";

/** A key of a field and what it says. */
interface Entry {
  readonly key: string;
  readonly value: string;
}

const MAX_WIDTH = 80;
const ENTRY = /^([^:"{}]+): +(.+)$/;
const BRACES = /^([^:"{}]+): +\{ *(.*?) *\}$/;
/** What parts the entries in braces: a comma outside quotes. */
const COMMA = /, *(?=(?:[^"]*"[^"]*")*[^"]*$)/;
/** What a value cannot hold bare in braces, or what starts a value of more than one line. */
const UNBRACED = /[,{}[\]#]|^[|>&*!]/;
const QUOTED = /^"[^"]*"$/;
const EARLIER_QUESTION = /\bboolean\b/g;
const QUESTION = "yes or no";

const findEntry = (text: string): Entry | null => {
  const [key = "", value = ""] = getCaptures(ENTRY, text) ?? [];
  return key === "" ? null : { key, value };
};

const getRenamed = (type: string): string => type.replace(EARLIER_QUESTION, QUESTION);

const getEntry = ({ key, value }: Entry): Entry => ({
  key,
  value: key === "type" ? getRenamed(value) : value,
});

/** The keys that tell a field with more to say from something else with lines under it. */
const FIELD_KEYS: ReadonlySet<string> = new Set(["type", "about"]);

/** A field's name and the lines that may be its keys, in braces or indented; null when it has none. */
const findLines = ({ text, inner }: HywayLine): { name: string; lines: string[] } | null => {
  const [name = "", braced = ""] = getCaptures(BRACES, text) ?? [];
  if (name !== "") return inner.length === 0 ? { name, lines: braced.split(COMMA) } : null;
  if (!text.endsWith(":") || inner.some((line) => line.inner.length > 0)) return null;
  return { name: text.slice(0, -1), lines: inner.map((line) => line.text) };
};

/** A field's name and keys; null when it has none, or holds something that is no key. */
const findEntries = (field: HywayLine): { name: string; entries: Entry[] } | null => {
  const found = findLines(field);
  if (found === null) return null;
  const entries = found.lines.flatMap((line) => findEntry(line) ?? []);
  const isField = entries.some(({ key }) => FIELD_KEYS.has(key));
  if (!isField || entries.length < found.lines.length) return null;
  return { name: found.name, entries: entries.map(getEntry) };
};

const isBraced = (value: string): boolean =>
  QUOTED.test(value) ? !value.includes(",") : !UNBRACED.test(value);

/**
 * A field with its keys on one line in braces when that fits in 80 columns, its `indent`
 * included, and no value holds a comma, and on a line each otherwise. A field of a type alone
 * is its name when the two are the same.
 */
export function getFormattedField(field: HywayLine, indent: number): HywayLine {
  const found = findEntries(field);
  if (found !== null) {
    const { name, entries } = found;
    const lines = entries.map(({ key, value }) => `${key}: ${value}`);
    const text = `${name}: { ${lines.join(", ")} }`;
    return indent + text.length <= MAX_WIDTH && entries.every(({ value }) => isBraced(value))
      ? { text, inner: [] }
      : { text: `${name}:`, inner: lines.map((line) => ({ text: line, inner: [] })) };
  }
  const entry = findEntry(field.text);
  if (entry === null || field.inner.length > 0) return field;
  const type = getRenamed(entry.value);
  return { text: entry.key === type ? type : `${entry.key}: ${type}`, inner: [] };
}
