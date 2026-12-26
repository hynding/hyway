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

Given("the project's file {string} is", function (this: LibraryWorld, file: string, text: string) {
  this.folder ??= mkdtempSync(join(tmpdir(), "hyway-project-"));
  const path = join(this.folder, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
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

Then("the hyway command should have passed", function (this: LibraryWorld) {
  assert.equal(getPresent(this.hywayCommand, "the command's result").exitCode, 0);
});

Then("the hyway command should have failed", function (this: LibraryWorld) {
  assert.equal(getPresent(this.hywayCommand, "the command's result").exitCode, 1);
});
