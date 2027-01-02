import assert from "assert";
import { readFileSync } from "fs";
import { basename, join, resolve } from "path";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getHywayGameReport } from "@/core/hyway/getHywayGameReport";
import { getHywayGlossary } from "@/core/hyway/getHywayGlossary";
import { getHywayOutline } from "@/core/hyway/getHywayOutline";
import { getHywaySuggestions } from "@/core/hyway/getHywaySuggestions";
import { getHywayFileNames } from "@/node/hyway/getHywayFileNames";
import { getPresent, type LibraryWorld } from "../world";
import type { HywayState } from "./world";

// The suite runs from languages/typescript.
const REPOSITORY = resolve(process.cwd(), "../..");
const WRAPPINGS = "languages/hyway";

const readTexts = (folder: string): { path: string; text: string }[] =>
  getHywayFileNames(join(REPOSITORY, folder)).map((name) => {
    const path = `${folder}/${name}`;
    return { path, text: readFileSync(join(REPOSITORY, path), "utf8") };
  });

const readGame = (world: LibraryWorld, folder: string): void => {
  world.hyway.editing.folder = folder;
  world.hyway.editing.files = readTexts(`${folder}/hyway`);
  world.hyway.wrappings = readTexts(WRAPPINGS).map(({ text }) => text);
};

const getFile = ({ editing }: HywayState, name: string): { path: string; text: string } =>
  getPresent(
    editing.files.find(({ path }) => basename(path) === name),
    name,
  );

/** The 1-based line of the file that says `said` and nothing else. */
const getLineOf = (state: HywayState, name: string, said: string): number => {
  const lines = getFile(state, name).text.split("\n");
  const index = lines.findIndex((line) => line.trim().replace(/^Then /, "") === said);
  assert.ok(index >= 0, `${name} has no line "${said}"`);
  return index + 1;
};

const getGlossary = ({ game, topic, topics, wrappings }: HywayState) =>
  getHywayGlossary([game, topic, ...topics], wrappings);

Given("the hyway files of {string}", function (this: LibraryWorld, folder: string) {
  readGame(this, folder);
});

Given(
  "the hyway files of {string} without {string}",
  function (this: LibraryWorld, folder: string, name: string) {
    readGame(this, folder);
    const { editing } = this.hyway;
    editing.files = editing.files.filter(({ path }) => basename(path) !== name);
  },
);

Given(
  "the line {string} of {string} is changed to {string}",
  function (this: LibraryWorld, line: string, name: string, changed: string) {
    const { editing } = this.hyway;
    const { path, text } = getFile(this.hyway, name);
    const place = getLineOf(this.hyway, name, line);
    const lines = text.split("\n");
    const written = lines.map((each, index) =>
      index + 1 === place ? each.replace(line, changed) : each,
    );
    editing.files = editing.files.map((file) =>
      file.path === path ? { path, text: written.join("\n") } : file,
    );
    editing.changed = { path, line: place };
  },
);

When("I report on the game", function (this: LibraryWorld) {
  const { editing, wrappings, maps } = this.hyway;
  editing.report = getHywayGameReport(editing.files, editing.folder, { wrappings, maps });
});

Then("the game should have no problems", function (this: LibraryWorld) {
  assert.deepEqual(this.hyway.editing.report.problems, []);
});

Then("the report should hold the file {string}", function (this: LibraryWorld, path: string) {
  assert.ok(this.hyway.editing.report.files.some((file) => file.path === path));
});

Then("the report should hold no files", function (this: LibraryWorld) {
  assert.deepEqual(this.hyway.editing.report.files, []);
});

Then(
  "the game's problems should be, at the changed line:",
  function (this: LibraryWorld, message: string) {
    const { report, changed } = this.hyway.editing;
    assert.deepEqual(report.problems, [{ ...changed, message }]);
  },
);

Then(
  "the game's warnings should be, at the changed line:",
  function (this: LibraryWorld, message: string) {
    const { report, changed } = this.hyway.editing;
    assert.deepEqual(report.warnings, [{ ...changed, message }]);
  },
);

Then("the game's problems should be:", function (this: LibraryWorld, table: DataTable) {
  const { folder, report } = this.hyway.editing;
  const expected = table.hashes().map(({ file = "", line = "", problem = "" }) => ({
    path: `${folder}/hyway/${file}`,
    line: line === "" ? null : getLineOf(this.hyway, file, line),
    message: problem,
  }));
  assert.deepEqual(report.problems, expected);
});

When("I outline the hyway file:", function (this: LibraryWorld, text: string) {
  this.hyway.editing.outline = getHywayOutline(text);
});

Then("the outline should be:", function (this: LibraryWorld, table: DataTable) {
  const expected = table.hashes().map(({ level, phrase, kind, line }) => ({
    phrase,
    kind,
    level: Number(level),
    line: Number(line),
  }));
  assert.deepEqual(this.hyway.editing.outline, expected);
});

When("I write as far as:", function (this: LibraryWorld, before: string) {
  this.hyway.editing.before = before;
});

Then(
  "the editor should be offered {string} for {string}",
  function (this: LibraryWorld, offered: string, typed: string) {
    const { before } = this.hyway.editing;
    const { length, suggestions } = getHywaySuggestions(before, getGlossary(this.hyway));
    assert.equal(suggestions.map(({ text }) => text.trim()).join(", "), offered);
    assert.equal(before.slice(before.length - length), typed);
  },
);

Then(
  "{string} should be offered with {string}",
  function (this: LibraryWorld, text: string, about: string) {
    const found = getGlossary(this.hyway).find((each) => each.text === text);
    assert.equal(found?.about, about);
  },
);
