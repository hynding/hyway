import type { HywayExpression } from "../HywayExpression.js";
import type { HywayPage } from "../HywayPage.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedAction } from "./getParsedAction.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedOverlay } from "./getParsedOverlay.js";
import { getParsedPageButton } from "./getParsedPageButton.js";
import { getTextParts } from "./getTextParts.js";

/** `key: value`, or `key:` with what is said under it. */
const ENTRY = /^([^:]+):(?: +(.+))?$/;
const INNER = /^\s/;
const TICKS = /^every (.+?)(?: while (.+))?$/;
const MOVING = /^(\d+) ms( a cell)?(?: when (.+))?$/;
const SETTING = /^(.+), from (.+) to (.+)$/;
const GUARDED = /^(.+?) (when|unless) (.+)$/;
const KEYS: ReadonlySet<string> = new Set([
  "title",
  "shows",
  "message",
  "buttons",
  "controls",
  "settings",
  "keys",
  "ticks",
  "moving",
  "leaving",
  "help",
  "overlay",
]);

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

/** A value the page shows: a text where it has braces in it, and an expression otherwise. */
const getShown = (text: string): HywayExpression =>
  text.includes("{")
    ? { kind: "text", parts: getTextParts(text, getParsedExpression) }
    : getParsedExpression(text);

const getSetting = ({ key, value }: Entry): HywayPage["settings"][number] => {
  const [option = "", from = "", to = ""] = getCaptures(SETTING, value) ?? [];
  if (option === "") throw getRefusal(`${key}: ${value}`);
  return { label: key, option, from: getParsedExpression(from), to: getParsedExpression(to) };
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
  const [done = text, word = "", condition = ""] = getCaptures(GUARDED, text) ?? [];
  if (done === "") return null;
  const action = getParsedAction(done);
  if (word !== "when" && word !== "unless") return { action, guard: null };
  return { action, guard: { word, condition: getParsedExpression(condition) } };
};

const getMoving = (text: string): HywayPage["moving"] => {
  if (text === "") return null;
  const [ms = "", perCell, condition = ""] = getCaptures(MOVING, text) ?? [];
  if (ms === "") throw getRefusal(`moving: ${text}`);
  return {
    ms,
    isPerCell: perCell !== "",
    condition: condition === "" ? null : getParsedExpression(condition),
  };
};

/**
 * Reads a page block: its `title`, what it `shows` (`Label: value`), its `message`, a value too,
 * its `buttons`, `controls` and `keys` (`name: what it does`), its `settings`
 * (`Label: <option>, from <number> to <number>`), `ticks` (`every <ms> while <condition>`), `moving` (`<number> ms`, or
 * `<number> ms a cell`, with a trailing `when`), `leaving` (what it does, with a trailing `when`
 * or `unless`), a line of `help` and its `overlay`, a table. Throws a RangeError for a line that
 * is none of these.
 */
export function getParsedPage(text: string): HywayPage {
  const entries = getEntries(text.split("\n"));
  const unknown = entries.find(({ key }) => !KEYS.has(key));
  if (unknown !== undefined) throw getRefusal(`${unknown.key}:`);
  const getValue = (key: string): string => entries.find((entry) => entry.key === key)?.value ?? "";
  const getInner = (key: string): readonly string[] =>
    entries.find((entry) => entry.key === key)?.inner ?? [];
  const getButtons = (key: string): HywayPage["buttons"] =>
    getInner(key)
      .map(getEntry)
      .map((entry) => getParsedPageButton(entry.key, entry.value));
  const message = getValue("message");
  return {
    title: getValue("title"),
    shows: getInner("shows")
      .map(getEntry)
      .map(({ key, value }) => ({ label: key, source: getShown(value) })),
    message: message === "" ? null : getShown(message),
    buttons: getButtons("buttons"),
    controls: getButtons("controls"),
    settings: getInner("settings").map(getEntry).map(getSetting),
    keys: getInner("keys")
      .map(getEntry)
      .map(({ key, value }) => ({ name: key, action: getParsedAction(value) })),
    clock: getClock(getValue("ticks")),
    leaving: getLeaving(getValue("leaving")),
    moving: getMoving(getValue("moving")),
    help: getValue("help"),
    overlay: getParsedOverlay(getInner("overlay")),
  };
}
