import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getProductFloat } from "@/core/data-types/floats/getProductFloat";
import { getSumFloat } from "@/core/data-types/floats/getSumFloat";
import { getPresent, type LibraryWorld } from "./world";

/** Canonical operation words, mapped to the functions that combine the values. */
const OPERATIONS: Partial<Record<string, (...values: number[]) => number>> = {
  sum: getSumFloat,
  product: getProductFloat,
};

Given("the following values", function (this: LibraryWorld, table: DataTable) {
  this.valueRows = table.hashes().map((row) => ({
    values: getPresent(row.values, "the values column").split(",").map(parseFloat),
    answer: parseFloat(getPresent(row.answer, "the answer column")),
  }));
});

When("I get the {word} of the values", function (this: LibraryWorld, operation: string) {
  const combine = OPERATIONS[operation];
  if (combine === undefined) throw new TypeError(`unknown operation "${operation}"`);
  this.results = this.valueRows.map((row) => combine(...row.values));
});

Then("the result should match the provided answer", function (this: LibraryWorld) {
  this.results.forEach((result, index) => {
    assert.strictEqual(result, getRequiredItem(this.valueRows, index).answer);
  });
});
