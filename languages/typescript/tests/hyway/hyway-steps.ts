import assert from "assert";
import { readdirSync, readFileSync } from "fs";
import { join, resolve } from "path";
import { Given, Then, When } from "@cucumber/cucumber";
import { getHywayBindingsCode } from "@/core/hyway/getHywayBindingsCode";
import { getHywayEngineCode } from "@/core/hyway/getHywayEngineCode";
import { getHywayEngineTypesCode } from "@/core/hyway/getHywayEngineTypesCode";
import { getHywayFeatureText } from "@/core/hyway/getHywayFeatureText";
import { getHywayFileCode } from "@/core/hyway/getHywayFileCode";
import { getHywayItemCode } from "@/core/hyway/getHywayItemCode";
import { getHywayParsingCode } from "@/core/hyway/getHywayParsingCode";
import { getHywayRunnerCode } from "@/core/hyway/getHywayRunnerCode";
import { getHywayStepsCode } from "@/core/hyway/getHywayStepsCode";
import { getHywayWorldCode } from "@/core/hyway/getHywayWorldCode";
import type { HywayLanguage } from "@/core/hyway/HywayLanguage";
import type { LibraryWorld } from "../world";
import { getSources } from "./world";

// The suite runs from languages/typescript.
const REPOSITORY = resolve(process.cwd(), "../..");
const EXTENSION = ".hyway";
const WHITE_SPACE = /\s+/g;
const TRAILING_COMMA = /,([)\]}])/g;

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

Given("the game's other topic:", function (this: LibraryWorld, text: string) {
  this.hyway.topics.push(text);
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

/** The text of every hyway file under `folder`, at any depth, in the order of their paths. */
const getHywayTexts = (folder: string): string[] =>
  readdirSync(join(REPOSITORY, folder), { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(EXTENSION))
    .sort()
    .map((name) => getFileText(join(folder, name)));

Given(
  "the hyway game {string} with every topic under {string}",
  function (this: LibraryWorld, game: string, folder: string) {
    this.hyway.game = getFileText(game);
    this.hyway.topics = getHywayTexts(folder).filter((text) => text !== this.hyway.game);
  },
);

/**
 * Code with its layout taken out: no white space, and no comma before a closing bracket,
 * which a formatter adds when it breaks a line.
 */
const getUnlaidText = (code: string): string =>
  code.replaceAll(WHITE_SPACE, "").replaceAll(TRAILING_COMMA, "$1");

Given("the hyway wrappings under {string}", function (this: LibraryWorld, folder: string) {
  this.hyway.wrappings = getHywayTexts(folder);
});

Given("the game's other topics under {string}", function (this: LibraryWorld, folder: string) {
  this.hyway.topics = getHywayTexts(folder).filter((text) => text !== this.hyway.game);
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

When("I write the hyway file in {word}", function (this: LibraryWorld, language: string) {
  this.text = getHywayFileCode(getSources(this.hyway), getLanguage(language));
});

Then(
  "the file {string} should be the written text, whatever its layout",
  function (this: LibraryWorld, file: string) {
    assert.strictEqual(getUnlaidText(getFileText(file)), getUnlaidText(this.text));
  },
);

Then(
  "writing the hyway file in {word} should fail with {string}",
  function (this: LibraryWorld, language: string, message: string) {
    assert.throws(
      () => getHywayFileCode(getSources(this.hyway), getLanguage(language)),
      (error: unknown) => error instanceof RangeError && error.message === message,
    );
  },
);

/** The writers of a game's test files and adapters, by the part a scenario names. */
const TEST_WRITERS: Partial<Record<string, typeof getHywayStepsCode>> = {
  steps: getHywayStepsCode,
  parsing: getHywayParsingCode,
  world: getHywayWorldCode,
  runner: getHywayRunnerCode,
  engine: getHywayEngineCode,
  // What the engines share is TypeScript's alone, as the bindings are Rust's.
  interface: (sources) => getHywayEngineTypesCode(sources),
  // The bindings are Rust's alone, so the language a scenario names is not passed on.
  bindings: (sources) => getHywayBindingsCode(sources),
};

const writeTestPart = (world: LibraryWorld, part: string, language: string): string => {
  const write = TEST_WRITERS[part];
  if (write === undefined) throw new TypeError(`unknown part of a game's tests: ${part}`);
  return write(getSources(world.hyway), getLanguage(language));
};

When(
  "I write the game's {word} in {word}",
  function (this: LibraryWorld, part: string, language: string) {
    this.text = writeTestPart(this, part, language);
  },
);

Then(
  "writing the game's {word} in {word} should fail with {string}",
  function (this: LibraryWorld, part: string, language: string, message: string) {
    assert.throws(
      () => writeTestPart(this, part, language),
      (error: unknown) => error instanceof RangeError && error.message === message,
    );
  },
);

Then(
  "the written text should name {string} in that order",
  function (this: LibraryWorld, names: string) {
    const expected = names.split(",");
    const places = expected.map((name) => this.text.indexOf(name));
    assert.ok(!places.includes(-1), `not every one of ${names} is in:\n${this.text}`);
    const actual = expected.toSorted((a, b) => this.text.indexOf(a) - this.text.indexOf(b));
    assert.deepStrictEqual(actual, expected);
  },
);

Then("the written text should hold:", function (this: LibraryWorld, text: string) {
  assert.ok(
    this.text.includes(text),
    `the written text does not hold:\n${text}\nIt is:\n${this.text}`,
  );
});

Then("the written text should be the file {string}", function (this: LibraryWorld, file: string) {
  assert.strictEqual(this.text, getFileText(file));
});

Then("the file {string} should hold the written text", function (this: LibraryWorld, file: string) {
  assert.ok(getFileText(file).includes(`\n${this.text}\n`), `${file} does not hold:\n${this.text}`);
});

Then(
  "the file {string} should hold the written text, whatever its layout",
  function (this: LibraryWorld, file: string) {
    const isHeld = getUnlaidText(getFileText(file)).includes(getUnlaidText(this.text));
    assert.ok(isHeld, `${file} does not hold:\n${this.text}`);
  },
);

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
