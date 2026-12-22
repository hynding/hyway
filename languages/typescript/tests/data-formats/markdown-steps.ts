import assert from "assert";
import { readdirSync, readFileSync } from "fs";
import { join, resolve } from "path";
import { Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getMarkdownText } from "@/core/data-formats/markdown/getMarkdownText";
import { getParsedMarkdown } from "@/core/data-formats/markdown/getParsedMarkdown";
import { getPresent, type LibraryWorld } from "../world";
import { getBlockRow } from "./parsing";

// The suite runs from languages/typescript.
const REPOSITORY = resolve(process.cwd(), "../..");

/** Every file under `folder` whose name ends with `extension`, as repository paths. */
const getFilesUnder = (folder: string, extension: string): string[] =>
  readdirSync(join(REPOSITORY, folder), { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(extension))
    .map((name) => join(folder, name));

When("I parse the markdown:", function (this: LibraryWorld, markdown: string) {
  this.markdown = getParsedMarkdown(markdown);
});

When(
  "I parse the markdown with windows line endings:",
  function (this: LibraryWorld, markdown: string) {
    this.markdown = getParsedMarkdown(markdown.replaceAll("\n", "\r\n"));
  },
);

When("I write the markdown:", function (this: LibraryWorld, markdown: string) {
  this.text = getMarkdownText(getParsedMarkdown(markdown));
});

Then("the markdown blocks should be:", function (this: LibraryWorld, table: DataTable) {
  const { blocks } = getPresent(this.markdown, "the parsed markdown");
  assert.deepStrictEqual(blocks.map(getBlockRow), table.rows());
});

Then("the markdown should have no blocks", function (this: LibraryWorld) {
  assert.deepStrictEqual(getPresent(this.markdown, "the parsed markdown").blocks, []);
});

Then("the front matter should be:", function (this: LibraryWorld, frontMatter: string) {
  assert.strictEqual(getPresent(this.markdown, "the parsed markdown").frontMatter, frontMatter);
});

Then("there should be no front matter", function (this: LibraryWorld) {
  assert.strictEqual(getPresent(this.markdown, "the parsed markdown").frontMatter, null);
});

// Written Markdown ends with a line break, which a scenario's text leaves out.
Then("the markdown text should be:", function (this: LibraryWorld, markdown: string) {
  assert.strictEqual(this.text, `${markdown}\n`);
});

Then("the markdown text should be empty", function (this: LibraryWorld) {
  assert.strictEqual(this.text, "");
});

Then(
  "every {string} file under {string} should be written back unchanged",
  function (this: LibraryWorld, extension: string, folder: string) {
    const files = getFilesUnder(folder, extension);
    assert.ok(files.length > 0, `no ${extension} files under ${folder}`);
    for (const file of files) {
      const text = readFileSync(join(REPOSITORY, file), "utf8");
      assert.strictEqual(getMarkdownText(getParsedMarkdown(text)), text, file);
    }
  },
);
