import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { getSplitMixRandom } from "../src/getSplitMixRandom.mjs";
import { openGamePage } from "../src/openGamePage.mjs";
import { playPages } from "../src/playPages.mjs";

/** The time each page's clock starts at, and the seed of its game: 1 January 2030. */
const SEED = Date.UTC(2030, 0, 1);
const PLAYER_SEED = 1;

Given("the {string} page of {string} on both engines", async function (renderer, game) {
  this.game = game;
  this.opened = await Promise.all(
    ["typescript", "rust"].map((engine) => {
      const path = `${game}/ui/${renderer}/index.html?engine=${engine}`;
      return openGamePage(this.browser, { address: this.getAddress(path), seed: SEED });
    }),
  );
});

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

Then("neither page should report an error", function () {
  assert.deepEqual(
    this.opened.flatMap(({ errors }) => errors),
    [],
  );
});
