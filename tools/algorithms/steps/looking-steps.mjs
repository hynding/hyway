import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { readAddress, readFacts, readText } from "./readPage.mjs";

const MAX_PLAYING_MS = 20_000;

Given("the algorithms page is open at {string}", async function (address) {
  await this.open(address);
});

When("I choose the lab {string}", async function (title) {
  await this.page.getByRole("navigation", { name: "Labs" }).getByText(title).click();
  await this.page.locator("#labs [aria-current=page]", { hasText: title }).waitFor();
});

When("I set {string} to {string}", async function (name, value) {
  const control = this.page.locator("#settings").getByLabel(name);
  const isChoice = await control.evaluate((element) => element.tagName === "SELECT");
  if (isChoice) await control.selectOption({ label: value });
  else await control.fill(value);
});

When("I press {string}", async function (name) {
  await this.page.getByRole("button", { name, exact: true }).click();
});

When("I press the drawing at {float} across, {float} down", async function (across, down) {
  const svg = this.page.locator("#scene svg");
  const place = await svg.evaluate(
    (element, [x, y]) => {
      const { x: left, y: top } = element.getBoundingClientRect();
      const point = new DOMPoint(x, y).matrixTransform(element.getScreenCTM());
      return { x: point.x - left, y: point.y - top };
    },
    [across, down],
  );
  await svg.click({ position: place });
});

When("I press the keys {string} on the drawing", async function (keys) {
  await this.page.locator("#scene").focus();
  for (const key of keys.split(", ")) await this.page.keyboard.press(key);
});

Then("the lab should be {string}", async function (title) {
  assert.equal(await readText(this.page, "lab-title"), title);
  assert.equal(await this.page.locator("#labs [aria-current=page]").innerText(), title);
});

Then("the address should be {string}", async function (address) {
  await this.page.waitForFunction((wanted) => location.hash === `#${wanted}`, address);
  assert.equal(readAddress(this.page), address);
});

Then("the step should be {string}", async function (step) {
  assert.equal(await readText(this.page, "step-name"), step);
});

Then("the steps should play to {string}", async function (step) {
  await this.page.waitForFunction(
    (wanted) => document.getElementById("step-name")?.textContent === wanted,
    step,
    { timeout: MAX_PLAYING_MS },
  );
});

Then("there should be a button {string}", async function (name) {
  await this.page.getByRole("button", { name, exact: true }).waitFor();
});

Then("the setting {string} should be {string}", async function (name, value) {
  assert.equal(await this.page.locator("#settings").getByLabel(name).inputValue(), value);
});

Then("there should be no setting {string}", async function (name) {
  assert.equal(await this.page.locator("#settings").getByLabel(name).isVisible(), false);
});

Then("the finding {string} should be {string}", async function (name, value) {
  assert.equal((await readFacts(this.page))[name], value);
});

Then("the page should fit its window at {int} wide", async function (width) {
  await this.page.setViewportSize({ width, height: 800 });
  const fullWidth = await this.page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(fullWidth <= width, `the page is ${fullWidth} wide`);
});
