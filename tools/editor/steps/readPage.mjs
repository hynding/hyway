import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

const TRIES_MS = 10_000;
const PAUSE_MS = 50;

/** Reads the page again and again until it says `expected`, or fails with what it said last. */
export async function expectSoon(read, expected) {
  const end = Date.now() + TRIES_MS;
  let said = await read();
  while (JSON.stringify(said) !== JSON.stringify(expected) && Date.now() < end) {
    await wait(PAUSE_MS);
    said = await read();
  }
  assert.deepEqual(said, expected);
}

/** The words of an element, without the space around them. */
export const readText = async (page, selector) => (await page.locator(selector).innerText()).trim();

/** The lines of the open file that are on screen, by their number. */
export const readLines = (page) => page.locator("#writing .cm-line").allTextContents();

/** The lines of a list whose buttons have a mark beside their words, as [mark, words]. */
export const readMarked = (page, selector) =>
  page
    .locator(`${selector} button`)
    .evaluateAll((buttons) =>
      buttons.map((button) => [
        button.querySelector(".editor-mark")?.textContent ?? "",
        button.firstChild.textContent,
      ]),
    );
