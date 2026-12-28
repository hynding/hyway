import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getAdjacentMathendArray } from "@/core/data-structures/arrays/getAdjacentMathendArray";
import { getCountedItems } from "@/core/data-structures/arrays/getCountedItems";
import { getFlattenedArray } from "@/core/data-structures/arrays/getFlattenedArray";
import { getStringSplitArray } from "@/core/data-structures/arrays/getStringSplitArray";
import { getGroupConsolidatedCollectionArray } from "@/core/data-structures/arrays/getGroupConsolidatedCollectionArray";
import { getPrependedItems } from "@/core/data-structures/arrays/getPrependedItems";
import { getRandomIndex } from "@/core/data-structures/arrays/getRandomIndex";
import { getRandomIndexOf } from "@/core/data-structures/arrays/getRandomIndexOf";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import type { LibraryWorld } from "./world";

/** Items written as a comma-separated list; an empty string is no items. */
const parseItems = (text: string): string[] => (text === "" ? [] : text.split(","));

/** Numbers written as a comma-separated list. */
const parseNumbers = (text: string): number[] => parseItems(text).map(Number);

/** An index as steps write it, with "none" for no index. */
const formatIndex = (index: number | null): string => (index === null ? "none" : String(index));

When(
  "I prepend {string} to the first {float} items",
  function (this: LibraryWorld, first: string, length: number) {
    this.text = getPrependedItems(first, this.items, length).join(",");
  },
);

Then("the prepended items should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then("the items should still be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.items.join(","), expected);
});

Then(
  "prepending {string} to the first {float} items should fail with {string}",
  function (this: LibraryWorld, first: string, length: number, message: string) {
    assert.throws(() => getPrependedItems(first, this.items, length), {
      name: "RangeError",
      message,
    });
  },
);

When(
  "I make a counted item of twice each whole number below {int}",
  function (this: LibraryWorld, count: number) {
    this.text = getCountedItems(count, (place) => place * 2).join(",");
  },
);

Then("the counted items should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When(
  "I request the default adjacent mathends of {string}",
  function (this: LibraryWorld, values: string) {
    this.results = getAdjacentMathendArray(parseNumbers(values));
  },
);

Then("the mathends should be {string}", function (this: LibraryWorld, result: string) {
  assert.deepStrictEqual(this.results, parseNumbers(result));
});

When(
  "I pick a random index of {string} with a fixed random of {float}",
  function (this: LibraryWorld, items: string, fixed: number) {
    this.text = formatIndex(getRandomIndex(parseItems(items), () => fixed));
  },
);

When(
  "I pick a random index of {string} in {string} with a fixed random of {float}",
  function (this: LibraryWorld, value: string, items: string, fixed: number) {
    this.text = formatIndex(getRandomIndexOf(parseItems(items), value, () => fixed));
  },
);

Then("the random index should be {string}", function (this: LibraryWorld, index: string) {
  assert.strictEqual(this.text, index);
});

When(
  "I flatten {string} to depth {int}",
  function (this: LibraryWorld, array: string, depth: number) {
    this.text = JSON.stringify(getFlattenedArray(parseJsonArray(array), depth));
  },
);

When(
  "I split the text {string} into pieces of {int}",
  function (this: LibraryWorld, text: string, length: number) {
    this.text = JSON.stringify(getStringSplitArray(text, length));
  },
);

Then("the array should be {string}", function (this: LibraryWorld, array: string) {
  assert.strictEqual(this.text, array);
});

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
  this.results = getAdjacentMathendArray(this.numbers, {
    side: side === "right" ? "end" : "start",
    equation: this.mathendEquation,
    emptyValue: this.emptyValue,
    matchCount: this.matchCount,
  });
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
