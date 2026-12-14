import assert from "node:assert/strict";
import { Then, When } from "@cucumber/cucumber";
import { canMove, continueGame } from "../src/index.ts";
import type { Game2048World } from "./world.ts";

When("I continue the game", function (this: Game2048World) {
  this.state = continueGame(this.game);
});

Then("no move should be possible", function (this: Game2048World) {
  assert.equal(canMove(this.game), false);
});

Then("the status should be {string}", function (this: Game2048World, status: string) {
  assert.equal(this.game.status, status);
});
