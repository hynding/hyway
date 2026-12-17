import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getAdjacentMathendArray } from "@/core/data-structures/arrays/getAdjacentMathendArray";
import { getGroupConsolidatedCollectionArray } from "@/core/data-structures/arrays/getGroupConsolidatedCollectionArray";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import type { LibraryWorld } from "./world";

/** Reads the first row of a table as numbers. */
const parseNumberRow = (table: DataTable): number[] =>
  getRequiredItem(table.raw(), 0).map((value) => parseFloat(value));

/** Reads one JSON array cell, such as `["A", "B"]`. */
const parseJsonArray = (text: string): unknown[] => {
  const value: unknown = JSON.parse(text.trim());
  if (!Array.isArray(value)) throw new TypeError(`"${text}" is not a JSON array`);
  return value as unknown[];
};

/** Canonical mathend operations: each turns a run of `count` equal values into one value. */
const MATHEND_OPERATIONS: Partial<Record<string, (count: number) => (value: number) => number>> = {
  sums: (count) => (value) => value * count,
};

Given("the following array", function (this: LibraryWorld, table: DataTable) {
  this.numbers = parseNumberRow(table);
});

Given("the adjacent mathend empty value is {int}", function (this: LibraryWorld, value: number) {
  this.emptyValue = value;
});

Given(
  "I wish to operate on the {word} of {int} adjacent mathend values",
  function (this: LibraryWorld, operation: string, count: number) {
    const toEquation = MATHEND_OPERATIONS[operation];
    if (toEquation === undefined) throw new TypeError(`unknown mathend operation "${operation}"`);
    this.mathendEquation = toEquation(count);
    this.matchCount = count;
  },
);

When("I request the adjacent mathends to the {word}", function (this: LibraryWorld, side: string) {
  const isFromEnd = side === "right";
  this.results = getAdjacentMathendArray(
    this.numbers,
    isFromEnd,
    this.mathendEquation,
    this.emptyValue,
    this.matchCount,
  );
});

Then("I should get the following array", function (this: LibraryWorld, table: DataTable) {
  assert.deepStrictEqual(this.results, parseNumberRow(table));
});

Given("the following set of arrays", function (this: LibraryWorld, table: DataTable) {
  this.groups = getRequiredItem(table.raw(), 0).map(parseJsonArray);
});

When("I request the indices of the unique grouped sets", function (this: LibraryWorld) {
  this.groups = getGroupConsolidatedCollectionArray(this.groups);
});

Then("I should get the following set of arrays", function (this: LibraryWorld, table: DataTable) {
  assert.deepStrictEqual(this.groups, getRequiredItem(table.raw(), 0).map(parseJsonArray));
});
