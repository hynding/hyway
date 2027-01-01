import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import type { AssociationRule } from "@/core/machine-learning/associations/AssociationRule";
import { getAssociationRules } from "@/core/machine-learning/associations/getAssociationRules";
import { getFrequentItemSets } from "@/core/machine-learning/associations/getFrequentItemSets";
import { parseList } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getRoundedText, parseNumberOptions } from "./parsing";
import { getResult, getText } from "./world";

const getBaskets = ({ algorithms }: LibraryWorld): string[][] => {
  const text = getText(algorithms, "baskets");
  return text === "" ? [] : text.split(";").map(parseList);
};

const findRules = (world: LibraryWorld): AssociationRule<string>[] =>
  getAssociationRules(getBaskets(world), parseNumberOptions(world.dataFormats.options));

Given("the baskets {string}", function (this: LibraryWorld, baskets: string) {
  this.algorithms.texts.set("baskets", baskets);
});

Then(
  "the frequent item sets with a support of {float} should be {string}",
  function (this: LibraryWorld, minSupport: number, expected: string) {
    const sets = getFrequentItemSets(getBaskets(this), minSupport).map(
      ({ items, support }) => `${items.join(",")} ${getRoundedText(support)}`,
    );
    assert.strictEqual(sets.join("; "), expected);
  },
);

When("I find the association rules", function (this: LibraryWorld) {
  const rows = findRules(this).map(({ given, implied, support, confidence, lift }) => [
    given.join(","),
    implied.join(","),
    ...[support, confidence, lift].map(getRoundedText),
  ]);
  this.algorithms.results.set("rules", rows.map((row) => row.join(" | ")).join("\n"));
});

Then("the association rules should be", function (this: LibraryWorld, table: DataTable) {
  const expected = table.rows().map((row) => row.join(" | "));
  assert.strictEqual(getResult(this.algorithms, "rules"), expected.join("\n"));
});

Then(
  "finding the association rules should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => findRules(this)),
      message,
    );
  },
);
