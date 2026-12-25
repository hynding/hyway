import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { restart, slide } from "../src/index.ts";
import type { Direction } from "../src/index.ts";
import { eventName, parseDirection } from "./parsing.ts";
import type { IceSlideWorld } from "./world.ts";

/** Slides once and keeps what the slide did for the Then steps. */
export function slideOnce(world: IceSlideWorld, direction: Direction): void {
  const result = slide(world.game, direction);
  world.state = result.state;
  world.hasMoved = result.events.length > 0;
  world.events = result.events;
}

When("I slide {string}", function (this: IceSlideWorld, direction: string) {
  slideOnce(this, parseDirection(direction));
});

When("I restart the level", function (this: IceSlideWorld) {
  this.state = restart(this.game);
});

Then("nothing should have moved", function (this: IceSlideWorld) {
  assert.equal(this.hasMoved, false);
});

Then("the moves should be {int}", function (this: IceSlideWorld, moves: number) {
  assert.equal(this.game.moves, moves);
});

Then("the events should be {string}", function (this: IceSlideWorld, names: string) {
  assert.equal(this.events.map(eventName).join(","), names);
});

Then("the status should be {string}", function (this: IceSlideWorld, status: string) {
  assert.equal(this.game.status, status);
});
