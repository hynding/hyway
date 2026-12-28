import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { getChunkedItems } from "@/core/data-structures/arrays/getChunkedItems";
import { getMovedItems } from "@/core/data-structures/arrays/getMovedItems";
import { getTrailingRunLength } from "@/core/data-structures/arrays/getTrailingRunLength";
import type { ListMove } from "@/core/data-structures/arrays/ListMove";
import { getPositionalNumber } from "@/core/math/digits/getPositionalNumber";
import { getThrownMessage } from "./machine-learning/world";
import type { LibraryWorld } from "./world";

/** Items written as a comma-separated list; an empty string is no items. */
const parseItems = (text: string): string[] => (text === "" ? [] : text.split(","));

/** Lists of items as steps write them, with a slash between lists. */
const formatLists = (lists: readonly (readonly string[])[]): string =>
  lists.map((list) => list.join(",")).join("/");

const moveItems = (text: string, move: ListMove): string =>
  formatLists(getMovedItems(text.split("/").map(parseItems), move));

Then(
  "the trailing run of {string} should be {int} long",
  function (this: LibraryWorld, items: string, length: number) {
    assert.strictEqual(getTrailingRunLength(parseItems(items)), length);
  },
);

When(
  "I move {int} items from list {int} to list {int} of {string}",
  function (this: LibraryWorld, count: number, from: number, to: number, lists: string) {
    this.text = moveItems(lists, { from, to, count });
  },
);

Then(
  "moving {int} items from list {int} to list {int} of {string} should fail with {string}",
  function (count: number, from: number, to: number, lists: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => moveItems(lists, { from, to, count })),
      message,
    );
  },
);

When("I chunk {string} by {int}", function (this: LibraryWorld, items: string, size: number) {
  this.text = formatLists(getChunkedItems(parseItems(items), size));
});

Then(
  "chunking {string} by {int} should fail with {string}",
  function (items: string, size: number, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getChunkedItems(parseItems(items), size)),
      message,
    );
  },
);

Then("the lists should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "the digits {string} should be {int} in base {int}",
  function (digits: string, expected: number, base: number) {
    assert.strictEqual(getPositionalNumber(parseItems(digits).map(Number), base), expected);
  },
);
