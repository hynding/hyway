import type { HywayPage } from "../HywayPage.js";
import { getCaptures } from "./getCaptures.js";
import { getPageRefusal } from "./getPageRefusal.js";
import { getParsedExpression } from "./getParsedExpression.js";

/** `every <ms>`, which waits after each tick. */
const WAITING = /^every (.+?)(?: while (.+))?$/;
/** `<count> each second`, which keeps a steady pace. */
const STEADY = /^(.+?) each second(?: while (.+))?$/;

/**
 * Reads what a page's `ticks` says: `every <ms>` or `<count> each second`, either with a trailing
 * `while <condition>`. Null for "". Throws a RangeError for anything else.
 */
export function getParsedPageClock(text: string): HywayPage["clock"] {
  if (text === "") return null;
  const steady = getCaptures(STEADY, text);
  const [amount = "", condition = ""] = steady ?? getCaptures(WAITING, text) ?? [];
  if (amount === "") throw getPageRefusal(`ticks: ${text}`);
  return {
    pace: steady === null ? "waiting" : "steady",
    amount: getParsedExpression(amount),
    condition: condition === "" ? null : getParsedExpression(condition),
  };
}
