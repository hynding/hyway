import assert from "assert";
import { readdirSync } from "fs";
import { join } from "path";
import { Then } from "@cucumber/cucumber";

const SOURCES = join(import.meta.dirname, "../src");

Then("every module in {string} should load by itself", async function (folder: string) {
  const root = join(SOURCES, folder);
  const files = readdirSync(root, { recursive: true, encoding: "utf8" });
  const modules = files.filter((file) => file.endsWith(".ts"));
  assert.ok(modules.length > 0);
  for (const file of modules) {
    await assert.doesNotReject(async () => import(join(root, file)), file);
  }
});
