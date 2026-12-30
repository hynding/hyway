import { setTimeout as pause } from "node:timers/promises";
import { findViewDifference } from "./findViewDifference.mjs";
import { getPageView } from "./getPageView.mjs";

/** Looks at the pages again while they differ: pictures arrive in the browser's own time. */
const MOST_LOOKS = 40;
const FRAME = 50;
const PAUSE = 50;

/**
 * Compares what a game's two pages show. Between two looks both clocks run for one frame, so the
 * games stay in step while a picture that has just arrived is drawn. Gives the last difference,
 * null when there is none, and the view.
 */
export const comparePages = async (pages) => {
  let compared = null;
  for (let look = 1; look <= MOST_LOOKS; look += 1) {
    const views = await Promise.all(pages.map(getPageView));
    compared = { difference: await findViewDifference(pages[0], views), view: views[1] };
    if (compared.difference === null) return compared;
    await pause(PAUSE);
    await Promise.all(pages.map((page) => page.clock.runFor(FRAME)));
  }
  return compared;
};
