import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { basename } from "node:path";
import { Then } from "@cucumber/cucumber";
import * as library from "hyway/core";
import { readFacts, readScene, readSources } from "./readPage.mjs";

const ROOT_URL = new URL("../../../", import.meta.url);
const CORE_URL = new URL("languages/typescript/src/core/", ROOT_URL);
const REPOSITORY_PATH = "/hynding/hyway/blob/master/";

/** The address of each lab, and of each choice that one of its settings offers. */
const getLabAddresses = async (page) => {
  const ids = await page
    .locator("#labs a")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href").slice(1)));
  const addresses = [];
  for (const id of ids) {
    await goTo(page, id);
    const choices = await page
      .locator("#settings option")
      .evaluateAll((options) =>
        options.map(
          ({ value, parentElement }) => `${new URLSearchParams([[parentElement.name, value]])}`,
        ),
      );
    addresses.push(id, ...choices.map((choice) => `${id}?${choice}`));
  }
  return addresses;
};

/** Goes to an address and waits until its lab is drawn. */
const goTo = (page, address) =>
  page.evaluate(
    (hash) =>
      new Promise((resolve) => {
        if (location.hash === `#${hash}`) resolve();
        window.addEventListener("hashchange", () => resolve(), { once: true });
        location.hash = hash;
      }),
    address,
  );

/** The library files that any lab links to, by their paths in the repository. */
const getShownFiles = async (page) => {
  const files = new Set();
  for (const address of await getLabAddresses(page)) {
    await goTo(page, address);
    for (const source of await readSources(page)) {
      files.add(new URL(source).pathname.replace(REPOSITORY_PATH, ""));
    }
  }
  return files;
};

Then(
  "every lab should draw each of its choices, from its first step to its last",
  async function () {
    const addresses = await getLabAddresses(this.page);
    for (const address of addresses) {
      await goTo(this.page, address);
      const last = await readScene(this.page);
      assert.ok(Object.keys(await readFacts(this.page)).length > 0, `${address} finds nothing`);
      const step = this.page.getByRole("slider", { name: "Step", exact: true });
      await step.fill(await step.getAttribute("min"));
      const first = await readScene(this.page);
      assert.match(first, /<svg/u);
      for (const scene of [first, last])
        assert.doesNotMatch(scene, /NaN|undefined|Infinity/u, address);
    }
  },
);

Then(
  "every function that a lab names should be in the library, in both languages",
  async function () {
    const files = await getShownFiles(this.page);
    const missing = [...files].filter((file) => !existsSync(new URL(file, ROOT_URL)));
    assert.deepEqual(missing, []);
  },
);

Then(
  "a lab should show every function of the library's folders {string} but these:",
  async function (folders, table) {
    const shown = new Set(
      [...(await getShownFiles(this.page))].map((file) => basename(file, ".ts")),
    );
    const functions = folders
      .split(", ")
      .flatMap((folder) => readdirSync(new URL(`${folder}/`, CORE_URL), { recursive: true }))
      .map((file) => basename(file, ".ts"))
      .filter((name) => name.startsWith("get") && name in library && !shown.has(name));
    const expected = table.hashes().map(({ function: name }) => name);
    assert.deepEqual(functions.sort(), expected.sort());
  },
);
