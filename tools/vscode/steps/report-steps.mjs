import assert from "node:assert/strict";
import { basename } from "node:path";
import { Then, When } from "@cucumber/cucumber";
import { expectSoon } from "./expectSoon.mjs";
import { vscode } from "./vscode.mjs";

/** Every problem the extension marks, as its place, the words marked and what is wrong. */
const readProblems = () =>
  vscode.languages.getDiagnostics().flatMap(([uri, diagnostics]) =>
    diagnostics
      .filter(({ source }) => source === "hyway")
      .map(({ range, message, severity }) => {
        const isWarning = severity === vscode.DiagnosticSeverity.Warning;
        const said = isWarning ? `Warning: ${message}` : message;
        return [`${basename(uri.fsPath)}:${range.start.line + 1}`, said];
      }),
  );

const readOutline = async (uri) => {
  const symbols = await vscode.commands.executeCommand("vscode.executeDocumentSymbolProvider", uri);
  return symbols?.map(({ name, children }) => [name, children.map((child) => child.name)]) ?? [];
};

When("{string} is changed on disk from {string} to {string}", function (path, said, changed) {
  this.changeOnDisk(path, (text) => {
    assert.ok(text.includes(said), `${path} does not say "${said}"`);
    return text.replace(said, changed);
  });
});

Then("the problems should be:", async function (table) {
  await expectSoon(readProblems, table.raw());
});

Then("there should be no problems", async function () {
  await expectSoon(readProblems, []);
});

Then("the words {string} should be marked", async function (words) {
  const { document } = this.editor;
  const readMarked = () =>
    vscode.languages.getDiagnostics(document.uri).map(({ range }) => document.getText(range));
  await expectSoon(readMarked, [words]);
});

Then("the outline should list {string} under {string}", async function (phrases, title) {
  const { uri } = this.editor.document;
  await expectSoon(() => readOutline(uri), [[title, phrases.split(", ")]]);
});
