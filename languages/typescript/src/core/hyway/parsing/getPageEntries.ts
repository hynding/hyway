import { getCaptures } from "./getCaptures.js";
import { getPageRefusal } from "./getPageRefusal.js";
import type { PageEntry } from "./PageEntry.js";

/** `key: value`, or `key:` with what is said under it. */
const ENTRY = /^([^:]+):(?: +(.+))?$/;
const INNER = /^\s/;
const INDENT = /^\s*/;

const getEntry = (line: string): PageEntry => {
  const captures = getCaptures(ENTRY, line);
  if (captures === null) throw getPageRefusal(line);
  const [key = "", value = ""] = captures;
  return { key, value, inner: [] };
};

const getIndent = (line: string): number => INDENT.exec(line)?.[0].length ?? 0;

/** Lines without the indent they all have. */
const getOutdented = (lines: readonly string[]): string[] => {
  const indent = Math.min(...lines.map(getIndent));
  return lines.map((line) => line.slice(indent).trimEnd());
};

/**
 * The lines that are not indented as entries, each with the lines indented under it. Throws a
 * RangeError for one that is no entry.
 */
export function getPageEntries(lines: readonly string[]): PageEntry[] {
  const entries: PageEntry[] = [];
  for (const line of lines) {
    const latest = entries.at(-1);
    if (!INNER.test(line)) entries.push(getEntry(line));
    else if (latest === undefined) throw getPageRefusal(line.trim());
    else entries[entries.length - 1] = { ...latest, inner: [...latest.inner, line] };
  }
  return entries.map((entry) => ({ ...entry, inner: getOutdented(entry.inner) }));
}
