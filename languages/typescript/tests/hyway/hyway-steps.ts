import assert from "assert";
import { readdirSync, readFileSync } from "fs";
import { join, resolve } from "path";
import { Given, Then, When } from "@cucumber/cucumber";
import { getHywayFeatureText } from "@/core/hyway/getHywayFeatureText";
import { getHywayItemCode } from "@/core/hyway/getHywayItemCode";
import type { HywayLanguage } from "@/core/hyway/HywayLanguage";
import type { LibraryWorld } from "../world";
import { getSources } from "./world";

// The suite runs from languages/typescript.
const REPOSITORY = resolve(process.cwd(), "../..");
const EXTENSION = ".hyway";

const getFileText = (file: string): string => readFileSync(join(REPOSITORY, file), "utf8");

const getLanguage = (name: string): HywayLanguage => {
  if (name !== "typescript" && name !== "rust") throw new TypeError(`unknown language: ${name}`);
  return name;
};

Given("the hyway game:", function (this: LibraryWorld, text: string) {
  this.hyway.game = text;
});

Given("the hyway topic:", function (this: LibraryWorld, text: string) {
  this.hyway.topic = text;
});

Given("the hyway wrapping:", function (this: LibraryWorld, text: string) {
  this.hyway.wrappings.push(text);
});

Given(
  "the hyway game {string} with its topic {string}",
  function (this: LibraryWorld, game: string, topic: string) {
    this.hyway.game = getFileText(game);
    this.hyway.topic = getFileText(topic);
  },
);

Given("the hyway wrappings under {string}", function (this: LibraryWorld, folder: string) {
  this.hyway.wrappings = readdirSync(join(REPOSITORY, folder), {
    recursive: true,
    encoding: "utf8",
  })
    .filter((name) => name.endsWith(EXTENSION))
    .map((name) => getFileText(join(folder, name)));
});

When(
  "I write the feature of the hyway topic for {string}",
  function (this: LibraryWorld, languages: string) {
    this.text = getHywayFeatureText(this.hyway.topic, languages.split(",").map(getLanguage));
  },
);

When(
  "I write the hyway item {string} in {word}",
  function (this: LibraryWorld, phrase: string, language: string) {
    this.text = getHywayItemCode(getSources(this.hyway), phrase, getLanguage(language));
  },
);

Then("the written text should be the file {string}", function (this: LibraryWorld, file: string) {
  assert.strictEqual(this.text, getFileText(file));
});

Then("the file {string} should hold the written text", function (this: LibraryWorld, file: string) {
  assert.ok(getFileText(file).includes(`\n${this.text}\n`), `${file} does not hold:\n${this.text}`);
});

Then("the written text should be:", function (this: LibraryWorld, text: string) {
  assert.strictEqual(this.text, text);
});

Then(
  "writing the hyway item {string} in {word} should fail with {string}",
  function (this: LibraryWorld, phrase: string, language: string, message: string) {
    assert.throws(
      () => getHywayItemCode(getSources(this.hyway), phrase, getLanguage(language)),
      (error: unknown) => error instanceof RangeError && error.message === message,
    );
  },
);
