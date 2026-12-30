import type { HywayLook } from "../HywayLook.js";
import { getCaptures } from "./getCaptures.js";
import { getPageEntries } from "./getPageEntries.js";
import { getPageRefusal } from "./getPageRefusal.js";
import type { PageEntry } from "./PageEntry.js";

const COLOURS = "colours";
const LAYOUT = "layout";
const IN_STATE = /^(.+?) when (.+)$/;
const SEPARATOR = ", ";

const getPart = ({ key, value }: PageEntry): HywayLook["parts"][number] => {
  if (value === "") throw getPageRefusal(`${key}:`);
  const [name = key, state = ""] = getCaptures(IN_STATE, key) ?? [];
  return { name, state, says: value.split(SEPARATOR) };
};

/**
 * Reads a `## Look` block: the names under `colours`, the `layout`, and a line per part of the page
 * (`header: on bar, 8 round at the top`), whose name may end in a state (`buttons when hovered`).
 * Throws a RangeError for a line that says nothing.
 */
export function getParsedLook(text: string): HywayLook {
  const entries = getPageEntries(text.split("\n"));
  const colours = entries.find(({ key }) => key === COLOURS);
  if (colours !== undefined && colours.value !== "") {
    throw getPageRefusal(`${COLOURS}: ${colours.value}`);
  }
  return {
    colours: getPageEntries(colours?.inner ?? []).map(({ key, value }) => ({ name: key, value })),
    layout: entries.find(({ key }) => key === LAYOUT)?.value ?? "",
    parts: entries.filter(({ key }) => key !== COLOURS && key !== LAYOUT).map(getPart),
  };
}
