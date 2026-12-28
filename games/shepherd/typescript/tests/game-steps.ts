import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import { getEuclideanDistance, getRequiredItem, getSeededRandom } from "hyway/core";
import { fromPens, getHerd, getPenCount, newGame, sort } from "../src/index.ts";
import {
  eventName,
  kindName,
  parseCritterTable,
  parseKind,
  parseOptions,
  statusName,
} from "./parsing.ts";
import type { ShepherdWorld } from "./world.ts";

Given("the options", function (this: ShepherdWorld, table: DataTable) {
  this.options = parseOptions(table);
});

Given("the penned critters", function (this: ShepherdWorld, table: DataTable) {
  const rows = parseCritterTable(table);
  this.herdCritters = rows;
});

Given("only the {string} pen has critters", function (this: ShepherdWorld, penText: string) {
  const pen = parseKind(penText);
  const herdCritters = this.known(this.herdCritters, "herd critters");
  this.herdCritters = getHerd(herdCritters, pen);
});

Given(
  "the critter is a {string} critter that looks like {string}",
  function (this: ShepherdWorld, kindText: string, lookText: string) {
    const kind = parseKind(kindText);
    const look = lookText.split(",").map(Number);
    const herdCritters = this.known(this.herdCritters, "herd critters");
    this.newcomer = { look, kind };
    const newcomer = this.known(this.newcomer, "newcomer");
    this.state = fromPens(herdCritters, newcomer, this.options);
  },
);

When("I start a new game with seed {int}", function (this: ShepherdWorld, seed: number) {
  this.state = newGame(this.options, getSeededRandom(seed));
});

When(
  "I sort the critter into {string} with seed {int}",
  function (this: ShepherdWorld, choiceText: string, seed: number) {
    const choice = parseKind(choiceText);
    ({ state: this.state, events: this.events } = sort(this.game, choice, getSeededRandom(seed)));
  },
);

When(
  "I sort every critter into {string} with seed {int}",
  function (this: ShepherdWorld, choiceText: string, seed: number) {
    const choice = parseKind(choiceText);
    for (let turn = 0; turn < this.game.options.rounds; turn += 1) {
      ({ state: this.state, events: this.events } = sort(this.game, choice, getSeededRandom(seed)));
    }
  },
);

Then("a new game should fail with {string}", function (this: ShepherdWorld, message: string) {
  assert.throws(() => newGame(this.options, getSeededRandom(0)), { name: "RangeError", message });
});

Then(
  "a game with these pens should fail with {string}",
  function (this: ShepherdWorld, message: string) {
    const herdCritters = this.known(this.herdCritters, "herd critters");
    assert.throws(() => fromPens(herdCritters, getRequiredItem(herdCritters, 0), this.options), {
      name: "RangeError",
      message,
    });
  },
);

Then(
  "the {string} pen should have {int} critters",
  function (this: ShepherdWorld, penText: string, count: number) {
    const pen = parseKind(penText);
    assert.equal(getPenCount(this.game, pen), count);
  },
);

Then(
  "the game should be at round {int} of {int}",
  function (this: ShepherdWorld, expected: number, last: number) {
    assert.equal(this.game.round, expected);
    assert.equal(this.game.options.rounds, last);
  },
);

Then(
  "the scores should be {int} for me and {int} for the shepherd",
  function (this: ShepherdWorld, mine: number, theirs: number) {
    assert.equal(this.game.playerScore, mine);
    assert.equal(this.game.shepherdScore, theirs);
  },
);

Then("my score should be {int}", function (this: ShepherdWorld, mine: number) {
  assert.equal(this.game.playerScore, mine);
});

Then("the game should be over", function (this: ShepherdWorld) {
  assert.ok(this.game.status !== "playing");
});

Then("every critter should look like something between 0 and 1", function (this: ShepherdWorld) {
  assert.ok(
    this.game.pens.every((penned) => penned.look.every((feature) => feature >= 0 && feature <= 1)),
  );
});

Then(
  "the herds should look at least {float} apart",
  function (this: ShepherdWorld, distance: number) {
    assert.ok(
      getEuclideanDistance(this.game.herds.left.look, this.game.herds.right.look) >= distance,
    );
  },
);

Then("the shepherd should have chosen {string}", function (this: ShepherdWorld, expected: string) {
  assert.equal(
    this.game.shepherdChoice === null ? "none" : kindName(this.game.shepherdChoice),
    expected,
  );
});

Then("the events should be {string}", function (this: ShepherdWorld, expected: string) {
  const events = this.events;
  assert.equal(events.map(eventName).join(","), expected);
});

Then("nothing should have happened", function (this: ShepherdWorld) {
  const events = this.events;
  assert.ok(events.length === 0);
});

Then("the status should be {string}", function (this: ShepherdWorld, expected: string) {
  assert.equal(statusName(this.game.status), expected);
});
