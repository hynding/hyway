import { getPageSetup } from "./getPageSetup.mjs";

const VIEWPORT = { width: 900, height: 800 };
/** Milliseconds the page's clock runs before it is stopped, and then to draw a first frame. */
const LEAD = 1000;
const FIRST_FRAMES = 100;

/**
 * Opens a game's page in a browser context of its own, with its clock stopped at `seed` (a time
 * in milliseconds), which is also what a Rust engine is seeded with. Gives the page and the errors
 * it reports.
 */
export const openGamePage = async (browser, { address, seed }) => {
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.clock.install({ time: seed - LEAD });
  await page.clock.pauseAt(seed);
  await page.addInitScript(getPageSetup(seed));
  await page.goto(address, { waitUntil: "networkidle" });
  await page.clock.runFor(FIRST_FRAMES);
  return { page, errors };
};
