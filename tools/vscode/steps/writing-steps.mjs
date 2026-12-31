import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { Given, Then, When } from "@cucumber/cucumber";
import { expectSoon } from "./expectSoon.mjs";
import { vscode } from "./vscode.mjs";

/** Longer than VS Code takes to show what is offered. */
const OFFER_MS = 500;
const MAX_TRIES = 10;

const readLines = ({ document }) => document.getText().split(/\r?\n/);

/** Where the words of the line that says `said` are. */
function findWords(editor, said) {
  const line = readLines(editor).findIndex((text) => text.trim().replace(/^Then /, "") === said);
  assert.ok(line >= 0, `no line says "${said}"`);
  const start = readLines(editor)[line].indexOf(said);
  return new vscode.Range(line, start, line, start + said.length);
}

const readOffered = async ({ document, selection }) => {
  const { items } = await vscode.commands.executeCommand(
    "vscode.executeCompletionItemProvider",
    document.uri,
    selection.active,
  );
  return items.map(({ label }) => (typeof label === "string" ? label : label.label));
};

Given("the hyway file {string} is open", async function (path) {
  await this.open(path);
});

When("I change {string} to {string}", async function (said, changed) {
  const range = findWords(this.editor, said);
  await this.editor.edit((edit) => edit.replace(range, changed));
});

When("I type {string} on a line after {string}", async function (words, said) {
  const { end } = findWords(this.editor, said);
  this.editor.selection = new vscode.Selection(end, end);
  await vscode.commands.executeCommand("type", { text: `\n${words}` });
});

When("I choose what is offered first", async function () {
  const { document } = this.editor;
  const { version } = document;
  for (let count = 0; count < MAX_TRIES && document.version === version; count += 1) {
    await vscode.commands.executeCommand("editor.action.triggerSuggest");
    await wait(OFFER_MS);
    await vscode.commands.executeCommand("acceptSelectedSuggestion");
  }
  assert.notEqual(document.version, version, "nothing was offered");
});

When("I format the file", async function () {
  await vscode.commands.executeCommand("editor.action.formatDocument");
});

Then("{string} should be offered first", async function (text) {
  await expectSoon(async () => (await readOffered(this.editor))[0], text);
});

Then("the hyway file should hold the line {string}", function (line) {
  assert.ok(readLines(this.editor).includes(line), readLines(this.editor).join("\n"));
});

Then("{string} should be selected", function (words) {
  assert.equal(this.editor.document.getText(this.editor.selection), words);
});
