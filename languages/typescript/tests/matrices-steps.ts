import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getBoxMatrix } from "@/core/data-structures/matrices/getBoxMatrix";
import { getColumnMatrix } from "@/core/data-structures/matrices/getColumnMatrix";
import { getRowMatrix } from "@/core/data-structures/matrices/getRowMatrix";
import { getUniqueValueIndicesFromMatrix } from "@/core/data-structures/matrices/getUniqueValueIndicesFromMatrix";
import type { LibraryWorld } from "./world";

/** A matrix written as rows separated by "|" and items separated by ",". */
const parseMatrix = (text: string): string[][] => text.split("|").map((row) => row.split(","));

Given("the following trimmed matrix", function (this: LibraryWorld, table: DataTable) {
  this.matrix = table.raw().map((row) => row.filter((value) => value.trim() !== ""));
});

When("I request the unique value indices from the matrix", function (this: LibraryWorld) {
  this.indices = getUniqueValueIndicesFromMatrix(this.matrix);
});

Then("I should get the following indices matrix", function (this: LibraryWorld, table: DataTable) {
  const expected = table.raw().map((row) => row.map((value) => parseInt(value, 10)));
  assert.deepStrictEqual(this.indices, expected);
});

When("I split the items into rows of {int}", function (this: LibraryWorld, length: number) {
  this.matrix = getRowMatrix(this.items, length);
});

When("I split the items into columns of {int}", function (this: LibraryWorld, length: number) {
  this.matrix = getColumnMatrix(this.items, length);
});

When(
  "I split the items into boxes {int} wide and {int} high",
  function (this: LibraryWorld, width: number, height: number) {
    this.matrix = getBoxMatrix(this.items, width, height);
  },
);

Then("the matrix should be {string}", function (this: LibraryWorld, matrix: string) {
  assert.deepStrictEqual(this.matrix, parseMatrix(matrix));
});
