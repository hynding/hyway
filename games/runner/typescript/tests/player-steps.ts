import assert from "node:assert/strict";
import { Then } from "@cucumber/cucumber";
import type { RunnerWorld } from "./world.ts";

Then("the player should be {string}", function (this: RunnerWorld, movement: string) {
  assert.equal(this.game.player.movement, movement);
});

Then("the altitude should be {int}", function (this: RunnerWorld, altitude: number) {
  assert.equal(this.game.player.altitude, altitude);
});
