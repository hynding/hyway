import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { getHint, getSolution } from "../src/index.ts";
import type { Direction } from "../src/index.ts";
import { slideOnce } from "./slide-steps.ts";
import type { IceSlideWorld } from "./world.ts";

function requiredSolution(world: IceSlideWorld): Direction[] {
  const solution = getSolution(world.game);
  if (solution === null) throw new Error("the level has no solution");
  return solution;
}

When("I follow the solution", function (this: IceSlideWorld) {
  for (const direction of requiredSolution(this)) slideOnce(this, direction);
});

Then("the par should be {int}", function (this: IceSlideWorld, par: number) {
  assert.equal(this.game.par, par);
});

Then("the solution should be {string}", function (this: IceSlideWorld, directions: string) {
  assert.equal(requiredSolution(this).join(","), directions);
});

Then("the hint should be {string}", function (this: IceSlideWorld, direction: string) {
  assert.equal(getHint(this.game) ?? "none", direction);
});

Then("the level should have no solution", function (this: IceSlideWorld) {
  assert.equal(getSolution(this.game), null);
  assert.equal(this.game.par, null);
});

Then("the moves should equal the par", function (this: IceSlideWorld) {
  assert.equal(this.game.moves, this.game.par);
});
