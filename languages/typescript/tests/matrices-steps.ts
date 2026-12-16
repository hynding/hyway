import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getExclusiveValueSetIndicesFromMatrix } from "@/core/data-structures/matrices/getExclusiveValueSetIndicesFromMatrix";
import { getUniqueValueIndicesFromMatrix } from "@/core/data-structures/matrices/getUniqueValueIndicesFromMatrix";
import type { LibraryWorld } from "./world";

Given("the following trimmed matrix", function (this: LibraryWorld, table: DataTable) {
  this.matrix = table.raw().map((row) => row.filter((value) => value.trim() !== ""));
});

When("I request the unique value indices from the matrix", function (this: LibraryWorld) {
  this.indices = getUniqueValueIndicesFromMatrix(this.matrix);
});

When("I request the exclusive value set indices from the matrix", function (this: LibraryWorld) {
  this.indices = getExclusiveValueSetIndicesFromMatrix(this.matrix);
});

Then("I should get the following indices matrix", function (this: LibraryWorld, table: DataTable) {
  const expected = table.raw().map((row) => row.map((value) => parseInt(value, 10)));
  assert.deepStrictEqual(this.indices, expected);
});
