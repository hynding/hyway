import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { getSplitMixRandom } from "../src/getSplitMixRandom.mjs";
import { openGamePage } from "../src/openGamePage.mjs";
import { playPages } from "../src/playPages.mjs";

/** The time each page's clock starts at, and the seed of its game: 1 January 2030. */
const SEED = Date.UTC(2030, 0, 1);
const PLAYER_SEED = 1;

/** Opens a game's page on each engine, with `settings` in its address after the engine. */
async function openPages(world, { game, renderer, settings }) {
  const opened = ["typescript", "rust"].map((engine) => {
    const path = `${game}/ui/${renderer}/index.html?engine=${engine}${settings}`;
    return openGamePage(world.browser, { address: world.getAddress(path), seed: SEED });
  });
  Object.assign(world, { game, opened: await Promise.all(opened) });
}

Given("the {string} page of {string} on both engines", async function (renderer, game) {
  await openPages(this, { game, renderer, settings: "" });
});

Given(
  "the {string} page of {string} on both engines with the settings {string}",
  async function (renderer, game, settings) {
    await openPages(this, { game, renderer, settings: `&${settings}` });
  },
);

When("{int} random plays are made on both", async function (count) {
  const pages = this.opened.map(({ page }) => page);
  const random = getSplitMixRandom(PLAYER_SEED);
  this.played = await playPages(this.game, pages, { count, random });
});

Then("both pages should show the same after each play", function () {
  assert.equal(this.played.difference, null);
});

Then("the board should have shown at least {int} views", function (least) {
  assert.ok(this.played.views.size >= least, `it showed ${this.played.views.size}`);
});

Then("the score should have been above 0", function () {
  assert.ok(this.played.best > 0);
});

Then("neither page should report an error", function () {
  assert.deepEqual(
    this.opened.flatMap(({ errors }) => errors),
    [],
  );
});
