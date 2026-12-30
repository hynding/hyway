import { countDifferentPixels } from "./countDifferentPixels.mjs";

/** Pixels that smoothed edges may change; the smallest thing drawn on a board covers far more. */
const MOST_PIXELS = 50;

/** The first line two views of a page differ in, or null when they show the same. */
export const findViewDifference = async (page, [typescript, rust]) => {
  for (const part of ["words", "icons", "board"]) {
    const [expected, actual] = [typescript, rust].map((view) => view[part].split("\n"));
    const line = expected.findIndex((text, index) => text !== actual[index]);
    if (line !== -1) return { part, typescript: expected[line], rust: actual[line] ?? "nothing" };
    if (actual.length > expected.length) {
      return { part, typescript: "nothing", rust: actual[expected.length] };
    }
  }
  if (typescript.picture === rust.picture) return null;
  const pixels = await countDifferentPixels(page, [typescript.picture, rust.picture]);
  return pixels > MOST_PIXELS ? { part: "picture", pixels } : null;
};
