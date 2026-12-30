import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { getFormattedHyway } from "@/core/hyway/getFormattedHyway";
import type { LibraryWorld } from "../world";

/** What was formatted, a file's text ending in a line break as a docstring's does not. */
const checkFormatted = ({ hyway }: LibraryWorld, text: string): void => {
  const { path, formatted } = hyway.formatting;
  assert.equal(formatted, `${text}\n`);
  assert.equal(getFormattedHyway(formatted, path), formatted, "formatting it again changes it");
};

When(
  "I format the hyway file {string}:",
  function (this: LibraryWorld, path: string, text: string) {
    const written = `${text}\n`;
    this.hyway.formatting = { path, written, formatted: getFormattedHyway(written, path) };
  },
);

Then("the formatted hyway should be:", function (this: LibraryWorld, text: string) {
  checkFormatted(this, text);
});

Then("the hyway file should be as it was", function (this: LibraryWorld) {
  assert.equal(this.hyway.formatting.formatted, this.hyway.formatting.written);
});
