import type { HywayPage } from "../HywayPage.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedRows } from "./getParsedRows.js";

/** `key: value`, or `key:` with what is said under it. */
const ENTRY = /^([^:]+):(?: +(.+))?$/;
const INNER = /^\s/;
const TICKS = /^every (.+?)(?: while (.+))?$/;
const INSTEAD = /^(.+?), shown as (.+) when (.+)$/;
const GUARDED = /^(.+?) (when|unless) (.+)$/;
const KEYS: ReadonlySet<string> = new Set([
  "title",
  "shows",
  "buttons",
  "keys",
  "ticks",
  "leaving",
  "overlay",
]);
/** What the columns after the first of an overlay's table are called. */
const OVERLAY_COLUMNS = "picture, text";

interface Entry {
  readonly key: string;
  readonly value: string;
  /** The lines indented under it, without their indent. */
  readonly inner: readonly string[];
}

const getRefusal = (line: string): RangeError =>
  new RangeError(`hyway cannot read "${line}" in a page`);

const getEntry = (line: string): Entry => {
  const captures = getCaptures(ENTRY, line);
  if (captures === null) throw getRefusal(line);
  const [key = "", value = ""] = captures;
  return { key, value, inner: [] };
};

/** The lines that are not indented as entries, each with the lines indented under it. */
const getEntries = (lines: readonly string[]): Entry[] => {
  const entries: Entry[] = [];
  for (const line of lines) {
    const latest = entries.at(-1);
    if (!INNER.test(line)) entries.push(getEntry(line));
    else if (latest === undefined) throw getRefusal(line.trim());
    else entries[entries.length - 1] = { ...latest, inner: [...latest.inner, line.trim()] };
  }
  return entries;
};

const getButton = ({ key, value }: Entry): HywayPage["buttons"][number] => {
  const [action = value, picture = "", condition = ""] = getCaptures(INSTEAD, value) ?? [];
  const instead = picture === "" ? null : { picture, condition: getParsedExpression(condition) };
  return { name: key, action, instead };
};

const getClock = (text: string): HywayPage["clock"] => {
  if (text === "") return null;
  const [delay = "", condition = ""] = getCaptures(TICKS, text) ?? [];
  if (delay === "") throw getRefusal(`ticks: ${text}`);
  return {
    delay: getParsedExpression(delay),
    condition: condition === "" ? null : getParsedExpression(condition),
  };
};

const getLeaving = (text: string): HywayPage["leaving"] => {
  const [action = text, word = "", condition = ""] = getCaptures(GUARDED, text) ?? [];
  if (action === "") return null;
  if (word !== "when" && word !== "unless") return { action, guard: null };
  return { action, guard: { word, condition: getParsedExpression(condition) } };
};

const getOverlay = (lines: readonly string[]): HywayPage["overlay"] => {
  const [header, ...rows] = getParsedRows(lines);
  if (header === undefined) return null;
  const [field = "", ...columns] = header;
  if (columns.join(", ") !== OVERLAY_COLUMNS) throw getRefusal(lines[0] ?? "");
  return {
    field,
    rows: rows.map(([word = "", picture = "", text = ""]) => ({ word, picture, text })),
  };
};

/**
 * Reads a page block: its `title`, what it `shows` (`Label: value`), its `buttons` and `keys`
 * (`name: what it does`), `ticks` (`every <ms> while <condition>`), `leaving` (what it does,
 * with a trailing `when` or `unless`) and its `overlay`, a table. Throws a RangeError for a line
 * that is none of these.
 */
export function getParsedPage(text: string): HywayPage {
  const entries = getEntries(text.split("\n"));
  const unknown = entries.find(({ key }) => !KEYS.has(key));
  if (unknown !== undefined) throw getRefusal(`${unknown.key}:`);
  const getValue = (key: string): string => entries.find((entry) => entry.key === key)?.value ?? "";
  const getInner = (key: string): readonly string[] =>
    entries.find((entry) => entry.key === key)?.inner ?? [];
  return {
    title: getValue("title"),
    shows: getInner("shows")
      .map(getEntry)
      .map(({ key, value }) => ({ label: key, source: getParsedExpression(value) })),
    buttons: getInner("buttons").map(getEntry).map(getButton),
    keys: getInner("keys")
      .map(getEntry)
      .map(({ key, value }) => ({ name: key, action: value })),
    clock: getClock(getValue("ticks")),
    leaving: getLeaving(getValue("leaving")),
    overlay: getOverlay(getInner("overlay")),
  };
}
