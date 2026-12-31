import type { HywayExpression } from "../HywayExpression.js";
import type { HywayPage } from "../HywayPage.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getGuardedText } from "./getGuardedText.js";
import { getPageEntries } from "./getPageEntries.js";
import { getPageRefusal } from "./getPageRefusal.js";
import { getParsedAction } from "./getParsedAction.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedGuide } from "./getParsedGuide.js";
import { getParsedOverlay } from "./getParsedOverlay.js";
import { getParsedPageButton } from "./getParsedPageButton.js";
import { getParsedPageClock } from "./getParsedPageClock.js";
import { getParsedSettings } from "./getParsedSettings.js";
import { getTextParts } from "./getTextParts.js";
import type { PageEntry } from "./PageEntry.js";

const MOVING = /^(\d+) ms( a cell)?(?: when (.+))?$/;
const STEP = /^(.+) each event$/;
const SEPARATOR = ", ";
const KEYS: ReadonlySet<string> = new Set([
  "title",
  "shows",
  "message",
  "buttons",
  "controls",
  "settings",
  "address",
  "keys",
  "ticks",
  "steps",
  "moving",
  "margin",
  "leaving",
  "pointing",
  "help",
  "overlay",
  "guide",
]);
/** The keys that may say when what is under them holds: `overlay unless <condition>:`. */
const GUARDED_KEYS: ReadonlySet<string> = new Set(["overlay", "guide"]);

/** An entry of a page, and when it holds, null for always. */
interface GuardedEntry extends PageEntry {
  readonly guard: HywaySentence["guard"];
}

const NOTHING_SAID: GuardedEntry = { key: "", value: "", inner: [], guard: null };

/** An entry with its key parted from what it says about when it holds. */
const getGuarded = (entry: PageEntry): GuardedEntry => {
  const { said, guard } = getGuardedText(entry.key);
  const isKnown = guard === null ? KEYS.has(said) : GUARDED_KEYS.has(said);
  if (!isKnown) throw getPageRefusal(`${entry.key}:`);
  return { ...entry, key: said, guard };
};

/** A value the page shows: a text where it has braces in it, and an expression otherwise. */
const getShown = (text: string): HywayExpression =>
  text.includes("{")
    ? { kind: "text", parts: getTextParts(text, getParsedExpression) }
    : getParsedExpression(text);

/** The transition of the page that takes in each event once it has played out, "" for none. */
const getStep = (text: string): string => {
  if (text === "") return "";
  const [phrase = ""] = getCaptures(STEP, text) ?? [];
  if (phrase === "") throw getPageRefusal(`steps: ${text}`);
  return phrase;
};

/** What is done and the trailing `when` or `unless` it is done under. */
const getGuardedAction = (text: string): NonNullable<HywayPage["leaving"]> => {
  const { said, guard } = getGuardedText(text);
  return { action: getParsedAction(said), guard };
};

const findGuardedAction = (text: string): HywayPage["leaving"] =>
  text === "" ? null : getGuardedAction(text);

const getMoving = (text: string): HywayPage["moving"] => {
  if (text === "") return null;
  const [ms = "", perCell, condition = ""] = getCaptures(MOVING, text) ?? [];
  if (ms === "") throw getPageRefusal(`moving: ${text}`);
  return {
    ms,
    isPerCell: perCell !== "",
    condition: condition === "" ? null : getParsedExpression(condition),
  };
};

/**
 * Reads a page block: its `title`, what it `shows` (`Label: value`), its `message`, a value too,
 * its `buttons`, `controls` and `keys` (`name: what it does`, a key's with a trailing `when` or
 * `unless`), its `settings`, the options its `address` may set, what it `ticks`, what its `steps` do
 * (`<transition> each event`), `moving` (`<number> ms`, or `<number> ms a cell`, with a trailing
 * `when`), the cells its `margin` is wide, what `leaving` it and `pointing` at its board do (each
 * with a trailing `when` or `unless`), a line of `help` and two tables, its `overlay` and its `guide`, whose keys may end in a `when` or an `unless`.
 * Throws a RangeError for a line that is none of these.
 */
export function getParsedPage(text: string): HywayPage {
  const entries = getPageEntries(text.split("\n")).map(getGuarded);
  const getSaid = (key: string): GuardedEntry =>
    entries.find((entry) => entry.key === key) ?? NOTHING_SAID;
  const getInner = (key: string): PageEntry[] => getPageEntries(getSaid(key).inner);
  const getButtons = (key: string): HywayPage["buttons"] =>
    getInner(key).map((entry) => getParsedPageButton(entry.key, entry.value));
  const message = getSaid("message").value;
  const address = getSaid("address").value;
  const overlay = getSaid("overlay");
  const guide = getSaid("guide");
  return {
    title: getSaid("title").value,
    shows: getInner("shows").map(({ key, value }) => ({ label: key, source: getShown(value) })),
    message: message === "" ? null : getShown(message),
    buttons: getButtons("buttons"),
    controls: getButtons("controls"),
    settings: getParsedSettings(getSaid("settings").inner),
    address: address === "" ? [] : address.split(SEPARATOR),
    keys: getInner("keys").map(({ key, value }) => ({ name: key, ...getGuardedAction(value) })),
    clock: getParsedPageClock(getSaid("ticks").value),
    step: getStep(getSaid("steps").value),
    margin: getSaid("margin").value,
    leaving: findGuardedAction(getSaid("leaving").value),
    pointing: findGuardedAction(getSaid("pointing").value),
    moving: getMoving(getSaid("moving").value),
    help: getSaid("help").value,
    overlay: getParsedOverlay(overlay.inner, overlay.guard),
    guide: getParsedGuide(guide.inner, guide.guard),
  };
}
