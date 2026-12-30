import type { HywayPageSetting } from "../HywayPageSetting.js";
import { getCaptures } from "./getCaptures.js";
import { getPageEntries } from "./getPageEntries.js";
import { getPageRefusal } from "./getPageRefusal.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getTextParts } from "./getTextParts.js";
import type { PageEntry } from "./PageEntry.js";

const SHOWN = /^(.+), shown when (.+)$/;
const WITHOUT = /^(.+), or (No [^,]+)$/;
const RANGE = /^(.+?), from (.+?) to (.+)$/;
const OPTION = /^[a-z][a-z0-9 ]*$/;

/** An option, with the numbers it goes from and to when the `text` says them. */
const getRanged = (text: string): Pick<HywayPageSetting, "option" | "range"> => {
  const [option = "", from = "", to = ""] = getCaptures(RANGE, text) ?? [];
  if (option === "") return { option: text, range: null };
  return { option, range: { from: getParsedExpression(from), to: getParsedExpression(to) } };
};

const getSetting = ({ key, value }: PageEntry, group: string): HywayPageSetting => {
  const [always = value, shown = ""] = getCaptures(SHOWN, value) ?? [];
  const [numbered = always, without = ""] = getCaptures(WITHOUT, always) ?? [];
  const ranged = getRanged(numbered);
  if (!OPTION.test(ranged.option)) throw getPageRefusal(`${key}: ${value}`);
  return {
    group,
    label: getTextParts(key, getParsedExpression),
    ...ranged,
    without,
    shown: shown === "" ? null : getParsedExpression(shown),
  };
};

/**
 * Reads the lines under a page's `settings`: `Label: <option>`, which may go on with `, from
 * <number> to <number>`, `, or No <thing>` and `, shown when <condition>`, or `Heading:` with such
 * lines indented under it. Throws a RangeError for a line that is neither.
 */
export function getParsedSettings(lines: readonly string[]): HywayPageSetting[] {
  return getPageEntries(lines).flatMap((entry) =>
    entry.value === ""
      ? getPageEntries(entry.inner).map((inner) => getSetting(inner, entry.key))
      : [getSetting(entry, "")],
  );
}
