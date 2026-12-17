import assert from "assert";
import fs from "fs";
import os from "os";
import path from "path";
import { After, Given, Then, When, type DataTable } from "@cucumber/cucumber";
import { generateIndexFiles } from "@/node/generateIndexFiles";
import { getPresent, type LibraryWorld } from "./world";

const scenarioFolder = (world: LibraryWorld): string => getPresent(world.folder, "the folder");

Given("a folder with the files", function (this: LibraryWorld, table: DataTable) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "hyway-index-"));
  this.folder = folder;
  table.hashes().forEach(({ path: file }) => {
    const filePath = path.join(folder, getPresent(file, "the path"));
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, "");
  });
});

When("I generate the index files", function (this: LibraryWorld) {
  generateIndexFiles(scenarioFolder(this));
});

When(
  "I generate the index files with the options",
  function (this: LibraryWorld, table: DataTable) {
    const options = table.rowsHash();
    generateIndexFiles(scenarioFolder(this), "ts", {
      includeFileExtensionInExportPath: options.includeFileExtensionInExportPath === "yes",
      exportExtension: getPresent(options.exportExtension, "the export extension"),
      includeFileExtensions: getPresent(options.includeFileExtensions, "the extensions").split(","),
    });
  },
);

Then("{string} should read", function (this: LibraryWorld, file: string, text: string) {
  assert.strictEqual(fs.readFileSync(path.join(scenarioFolder(this), file), "utf8"), text);
});

Then("{string} should not exist", function (this: LibraryWorld, file: string) {
  assert.strictEqual(fs.existsSync(path.join(scenarioFolder(this), file)), false);
});

After(function (this: LibraryWorld) {
  if (this.folder !== undefined) fs.rmSync(this.folder, { recursive: true, force: true });
});
