import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { expectSoon, readMarked, readText } from "./readPage.mjs";

const getGame = (page) => page.frameLocator("#play-frame");

const readCover = (page) => getGame(page).locator("#overlay");

When("I look at {string}", async function (name) {
  await this.page.locator("#results").getByRole("button", { name, exact: false }).first().click();
});

When("I press {string}", async function (key) {
  await this.page.keyboard.press(key);
});

Then("the scenarios of each game of the project should all hold", async function () {
  const choice = this.page.locator("#game");
  const folders = await choice
    .locator("option")
    .evaluateAll((options) => options.map(({ value }) => value));
  assert.ok(folders.length > 1);
  for (const folder of folders) {
    await choice.selectOption(folder);
    await expectSoon(() => readText(this.page, "#path"), `${folder}/hyway/game.hyway`);
    await expectSoon(
      async () => /^(\d+) of \1$/.test(await readText(this.page, "#scenarios-count")),
      true,
    );
    assert.notEqual(await readText(this.page, "#scenarios-count"), "0 of 0", folder);
  }
});

Then("the scenarios should be {string}", async function (count) {
  await expectSoon(() => readText(this.page, "#scenarios-count"), count);
});

Then("the scenarios should be listed from:", async function (table) {
  const rows = table.raw();
  const listed = await readMarked(this.page, "#scenarios-list");
  assert.deepEqual(listed.slice(0, rows.length), rows);
});

Then("the game should show the score {string}", async function (score) {
  await expectSoon(() => getGame(this.page).locator("#score").textContent(), score);
});

Then("nothing should cover the game's board", async function () {
  await expectSoon(() => readCover(this.page).isVisible(), false);
});

Then("the game should be covered by {string}", async function (words) {
  await expectSoon(async () => (await readCover(this.page).innerText()).trim(), words);
});

Then("the game should be noted {string}", async function (note) {
  await expectSoon(() => readText(this.page, "#play-note"), note);
});
