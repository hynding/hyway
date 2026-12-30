import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Given, Then, When } from "@cucumber/cucumber";
import { createCssVariablesTheme, createHighlighter } from "shiki";
import { getSiteTheme } from "../highlighting/getSiteTheme.mjs";
import { getTokenKind } from "../highlighting/getTokenKind.mjs";
import { hywayGrammar } from "../highlighting/hywayGrammar.mjs";
import { expectSoon, readLines, readMarked, readText } from "./readPage.mjs";

const REPOSITORY_URL = new URL("../../../", import.meta.url);

/** How many times half a screen is gone down before a line counts as not there. */
const MAX_SCREENS = 40;
/** Longer than a frame takes to draw. */
const FRAME_MS = 50;

const readProjectFile = (path) => readFile(new URL(path, REPOSITORY_URL), "utf8");

/** Every coloured word of a hyway file with its colour's class, as the site's highlighter has them. */
async function getSiteColours(text) {
  const theme = getSiteTheme(createCssVariablesTheme);
  const highlighter = await createHighlighter({ themes: [theme], langs: [hywayGrammar] });
  return highlighter
    .codeToTokensBase(text, { lang: hywayGrammar.name, theme: theme.name })
    .map((line) =>
      line
        .map((token) => [getTokenKind(token), token.content])
        .filter(([kind]) => kind !== null)
        .map(([kind, words]) => `${kind} ${words}`),
    );
}

const readColours = (page) =>
  page
    .locator("#writing .cm-line")
    .evaluateAll((lines) =>
      lines.map((line) =>
        [...line.querySelectorAll("[class^=code-]")].map(
          (word) => `${word.className.replace("code-", "")} ${word.textContent}`,
        ),
      ),
    );

/** Puts the caret at the end of the line that says `said`, going down the file until it is there. */
async function goToEndOf(page, said) {
  const isSaying = (line) => line.trim().replace(/^Then /, "") === said;
  const scroller = page.locator("#writing .cm-scroller");
  await scroller.evaluate((area) => area.scrollTo(0, 0));
  for (let count = 0; count < MAX_SCREENS; count += 1) {
    const index = (await readLines(page)).findIndex(isSaying);
    if (index < 0) {
      await scroller.evaluate((area) => area.scrollBy(0, area.clientHeight / 2));
    } else {
      await page.locator("#writing .cm-line").nth(index).click();
      await page.keyboard.press("End");
      // The lines on screen may have moved on between reading them and the click.
      const reached = await page.locator("#writing .cm-activeLine").textContent();
      if (isSaying(reached)) return;
    }
    // The lines that came into view are drawn in the next frame.
    await page.waitForTimeout(FRAME_MS);
  }
  assert.fail(`no line says "${said}"`);
}

Given("the editor is open at {string}", async function (path) {
  await this.open(path);
});

When("I open the editor again", async function () {
  await this.page.reload();
  await this.page.locator("#editor[aria-busy=false]").waitFor();
});

When("I change {string} to {string}", async function (said, changed) {
  await goToEndOf(this.page, said);
  for (let count = 0; count < said.length; count += 1) {
    await this.page.keyboard.press("Shift+ArrowLeft");
  }
  await this.page.keyboard.insertText(changed);
  await this.page.keyboard.press("Escape");
});

When("I type {string} on a line after {string}", async function (words, said) {
  await goToEndOf(this.page, said);
  await this.page.keyboard.press("Enter");
  await this.page.keyboard.type(words);
});

When("I choose what is offered", async function () {
  // CodeMirror takes no choice in the first moments of a list, lest it was meant for the text.
  await this.page.waitForTimeout(200);
  await this.page.keyboard.press("Enter");
});

When("I format the file", async function () {
  await this.page.getByRole("button", { name: "Format" }).click();
});

When("I add the topic {string}", async function (name) {
  await this.page.getByLabel("New topic").fill(name);
  await this.page.getByRole("button", { name: "Add" }).click();
});

Then("the open file should be {string}", async function (path) {
  await expectSoon(() => readText(this.page, "#path"), path);
});

Then("the hyway file should hold the line {string}", async function (line) {
  await expectSoon(async () => (await readLines(this.page)).includes(line), true);
});

Then("the hyway file should be coloured as the site colours it", async function () {
  const expected = await getSiteColours(await readProjectFile(await readText(this.page, "#path")));
  const shown = await readColours(this.page);
  assert.ok(shown.length > 1);
  assert.deepEqual(shown, expected.slice(0, shown.length));
});

Then("the outline should list {string}", async function (phrases) {
  const outline = await readMarked(this.page, "#outline");
  assert.equal(outline.map(([, phrase]) => phrase).join(", "), phrases);
});

Then("{string} should be offered", async function (text) {
  const offered = this.page.locator(".cm-tooltip-autocomplete .cm-completionLabel");
  await expectSoon(async () => (await offered.allTextContents()).includes(text), true);
});
