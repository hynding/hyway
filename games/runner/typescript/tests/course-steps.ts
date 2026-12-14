import assert from "node:assert/strict";
import { Given, Then } from "@cucumber/cucumber";
import { spawnGap, speed, waveSize } from "../src/index.ts";
import { parseObstacleKind } from "./parsing.ts";
import type { RunnerWorld } from "./world.ts";

Given("a {word} at {int}", function (this: RunnerWorld, kind: string, x: number) {
  const game = this.game;
  const obstacle = { id: game.nextId, kind: parseObstacleKind(kind), x, defeated: false, ticks: 0 };
  this.state = { ...game, obstacles: [...game.obstacles, obstacle], nextId: game.nextId + 1 };
});

Given("the distance is {int}", function (this: RunnerWorld, distance: number) {
  this.state = { ...this.game, distance };
});

Then("the distance should be {int}", function (this: RunnerWorld, distance: number) {
  assert.equal(this.game.distance, distance);
});

Then("the {word} should be defeated", function (this: RunnerWorld, kind: string) {
  const obstacle = this.game.obstacles.find((o) => o.kind === parseObstacleKind(kind));
  assert.ok(obstacle, `no ${kind}`);
  assert.ok(obstacle.defeated, `the ${kind} is not defeated`);
});

Then("there should be {int} obstacle(s)", function (this: RunnerWorld, count: number) {
  assert.equal(this.game.obstacles.length, count);
});

Then("there should be {int} shot(s)", function (this: RunnerWorld, count: number) {
  assert.equal(this.game.projectiles.length, count);
});

Then("the speed should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(speed(this.game), expected);
});

Then("the spawn gap should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(spawnGap(this.game), expected);
});

Then("the wave size should be {int}", function (this: RunnerWorld, expected: number) {
  assert.equal(waveSize(this.game), expected);
});
