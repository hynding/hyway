import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Then, When } from "@cucumber/cucumber";
import { expectSoon, readMarked, readText } from "./readPage.mjs";

const REPOSITORY_URL = new URL("../../../", import.meta.url);

const readWrittenCode = (page) => page.locator("#written-code").textContent();

const readChangedPaths = (page) => page.locator("#changes-list code").allTextContents();

/** The entry of a file in the list of changes, with the list open. */
async function openChange(page, path) {
  const button = page.getByRole("button", { name: /^Changes/ });
  if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
  return page.locator("#changes-list li").filter({ hasText: path });
}

When("I look at the written-out file {string}", async function (name) {
  const choice = this.page.locator("#written");
  const path = await choice
    .locator("option")
    .evaluateAll((options, end) => options.find(({ value }) => value.endsWith(end)).value, name);
  await choice.selectOption(path);
});

When("I choose the problem of {string}", async function (place) {
  await this.page.locator("#problems-list button").filter({ hasText: place }).click();
});

When("I undo the change of {string}", async function (path) {
  const change = await openChange(this.page, path);
  await change.getByRole("button", { name: "Undo" }).click();
});

Then("the status should be {string}", async function (status) {
  await expectSoon(() => readText(this.page, "#status"), status);
});

Then("the written-out file should be {string}", async function (name) {
  const path = await this.page.locator("#written").inputValue();
  assert.ok(path.endsWith(`/${name}`), path);
});

Then("the written-out code should be the file of the project", async function () {
  const path = await this.page.locator("#written").inputValue();
  const text = await readFile(new URL(path, REPOSITORY_URL), "utf8");
  await expectSoon(async () => (await readWrittenCode(this.page)).trimEnd(), text.trimEnd());
});

Then("the changed lines of the written-out code should hold {string}", async function (words) {
  const changed = this.page.locator(".editor-line--changed");
  await expectSoon(async () => (await changed.allTextContents()).join("").includes(words), true);
});

Then("a picture should be shown", async function () {
  const picture = this.page.locator("#written-picture");
  await expectSoon(() => picture.evaluate((image) => image.naturalWidth > 0), true);
  assert.ok(await picture.isVisible());
});

Then("each game of the project should be written out with no problems", async function () {
  const choice = this.page.locator("#game");
  const folders = await choice
    .locator("option")
    .evaluateAll((options) => options.map(({ value }) => value));
  assert.ok(folders.length > 1);
  for (const folder of folders) {
    await choice.selectOption(folder);
    await expectSoon(() => readText(this.page, "#path"), `${folder}/hyway/game.hyway`);
    await expectSoon(
      async () => /^\d+ files written out, 0 changed$/.test(await readText(this.page, "#status")),
      true,
    );
  }
});

Then("the problems should be:", async function (table) {
  await expectSoon(() => readMarked(this.page, "#problems-list"), table.raw());
});

Then("there should be no problems", async function () {
  await expectSoon(() => readMarked(this.page, "#problems-list"), []);
  assert.ok(await this.page.locator("#problems").isHidden());
});

/** Waits for the first mark of a severity (`error`, `warning`) to be beside a line. */
async function expectMark(page, severity, line) {
  // A line's number and its mark are in two gutters, level with each other.
  const read = () =>
    page.locator("#writing").evaluate((area, kind) => {
      const mark = area.querySelector(`.cm-lint-marker-${kind}`)?.getBoundingClientRect();
      const numbers = [...area.querySelectorAll(".cm-lineNumbers .cm-gutterElement")];
      const beside = numbers.find((number) => {
        const { top, bottom } = number.getBoundingClientRect();
        return mark !== undefined && mark.top >= top - 1 && mark.top < bottom;
      });
      return beside?.textContent ?? "";
    }, severity);
  await expectSoon(read, String(line));
}

Then("line {int} should be marked", async function (line) {
  await expectMark(this.page, "error", line);
});

Then("line {int} should be marked as a warning", async function (line) {
  await expectMark(this.page, "warning", line);
});

Then("the changes should be {string}", async function (paths) {
  await expectSoon(async () => (await readChangedPaths(this.page)).join(", "), paths);
});

Then("the change of {string} should open on GitHub as a new file", async function (path) {
  const change = await openChange(this.page, path);
  const address = new URL(
    await change.getByRole("link", { name: "Open on GitHub" }).getAttribute("href"),
  );
  const folder = path.slice(0, path.lastIndexOf("/"));
  assert.equal(address.pathname, `/hynding/hyway/new/master/${folder}`);
  assert.equal(address.searchParams.get("filename"), path.slice(folder.length + 1));
  assert.match(address.searchParams.get("value"), /^# /);
});
