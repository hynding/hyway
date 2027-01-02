import assert from "assert";
import { mkdirSync, mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";
import { Given, Then, When } from "@cucumber/cucumber";
import { getHywayCommandResult } from "@/node/hyway/getHywayCommandResult";
import { getPresent, type LibraryWorld } from "../world";

const runCommand = async (world: LibraryWorld, words: string): Promise<void> => {
  world.hywayCommand = await getHywayCommandResult(
    words.split(" ").filter((word) => word !== ""),
    getPresent(world.folder, "the project's folder"),
  );
};

const writeProjectFile = (world: LibraryWorld, file: string, text: string): void => {
  world.folder ??= mkdtempSync(join(tmpdir(), "hyway-project-"));
  const path = join(world.folder, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

Given("the project's file {string} is", function (this: LibraryWorld, file: string, text: string) {
  writeProjectFile(this, file, text);
});

Given("the project has each language's map", function (this: LibraryWorld) {
  for (const [language, map] of Object.entries(this.hyway.maps)) {
    writeProjectFile(this, `languages/hyway/maps/${language}.yaml`, map);
  }
});

Given("I ran the hyway command {string}", async function (this: LibraryWorld, words: string) {
  await runCommand(this, words);
});

When("I run the hyway command {string}", async function (this: LibraryWorld, words: string) {
  await runCommand(this, words);
});

Then("the hyway command should say", function (this: LibraryWorld, text: string) {
  assert.equal(getPresent(this.hywayCommand, "the command's result").lines.join("\n"), text);
});

Then("the hyway command should warn", function (this: LibraryWorld, text: string) {
  const { lines } = getPresent(this.hywayCommand, "the command's result");
  assert.equal(lines.filter((line) => line.includes(": warning: ")).join("\n"), text);
});

Then("the hyway command should have passed", function (this: LibraryWorld) {
  const { exitCode, lines } = getPresent(this.hywayCommand, "the command's result");
  assert.equal(exitCode, 0, lines.join("\n"));
});

Then("the hyway command should have failed", function (this: LibraryWorld) {
  assert.equal(getPresent(this.hywayCommand, "the command's result").exitCode, 1);
});
