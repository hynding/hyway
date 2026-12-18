import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { fromPens, sort } from "../src/index.ts";
import { parseFeatures, parseKind, parsePens } from "./parsing.ts";
import type { ShepherdWorld } from "./world.ts";

Given("the pens", function (this: ShepherdWorld, table: DataTable) {
  this.pens = parsePens(table);
});

Given(
  "the critter is a {string} critter that looks like {string}",
  function (this: ShepherdWorld, kind: string, features: string) {
    const critter = { kind: parseKind(kind), features: parseFeatures(features) };
    this.state = fromPens(this.pens, critter, this.options);
  },
);

When("I sort the critter into {string}", function (this: ShepherdWorld, choice: string) {
  const result = sort(this.game, parseKind(choice), this.random);
  this.state = result.state;
  this.events = result.events;
});

When("I sort every critter into {string}", function (this: ShepherdWorld, choice: string) {
  while (this.game.status === "playing") {
    this.state = sort(this.game, parseKind(choice), this.random).state;
  }
});

Then("the shepherd should have chosen {string}", function (this: ShepherdWorld, expected: string) {
  const sorted = this.events.find((event) => event.type === "sorted");
  assert.equal(sorted?.shepherdChoice, expected);
});

Then(
  "the scores should be {int} for me and {int} for the shepherd",
  function (this: ShepherdWorld, mine: number, shepherds: number) {
    assert.equal(this.game.playerScore, mine);
    assert.equal(this.game.shepherdScore, shepherds);
  },
);

Then("my score should be {int}", function (this: ShepherdWorld, score: number) {
  assert.equal(this.game.playerScore, score);
});

Then(
  "the {string} pen should have {int} critters",
  function (this: ShepherdWorld, pen: string, count: number) {
    assert.equal(this.game.pens.filter((critter) => critter.kind === pen).length, count);
  },
);

Then("the events should be {string}", function (this: ShepherdWorld, expected: string) {
  assert.equal(this.events.map((event) => event.type).join(","), expected);
});

Then(
  "starting from only the {string} pen should fail with {string}",
  function (this: ShepherdWorld, pen: string, message: string) {
    const pens = this.pens.filter((critter) => critter.kind === pen);
    assert.throws(() => fromPens(pens, this.game.critter, this.options), { message });
  },
);
