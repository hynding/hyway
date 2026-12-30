import type { HywayPage } from "../../HywayPage.js";
import { getControlId } from "./getControlId.js";

/** The ids a page has, or may have, for parts of its own. */
const OWN_IDS = [
  "board",
  "stage",
  "answer",
  "settings",
  "overlay",
  "overlay-icon",
  "overlay-text",
  "overlay-guide",
  "overlay-detail",
  "overlay-button",
];

/**
 * Throws a RangeError for two labels of a page that come to the same id, and for one that comes to
 * that of another part of the page, or to none.
 */
export function refuseSharedIds({ shows, buttons, controls, settings }: HywayPage): void {
  const taken = new Set(["", ...OWN_IDS]);
  const names = [...buttons, ...controls].map(({ name }) => name);
  for (const label of [...[...shows, ...settings].map((labelled) => labelled.label), ...names]) {
    const id = getControlId(label);
    if (taken.has(id)) {
      throw new RangeError(`hyway cannot call "${label}" "${id}" on a page: that is taken`);
    }
    taken.add(id);
  }
}
