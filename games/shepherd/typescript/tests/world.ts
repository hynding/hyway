import { setWorldConstructor, World } from "@cucumber/cucumber";
import type { Critter, GameEvent, GameState, Options, Rng } from "../src/index.ts";

/** Scenario state for the shepherd steps: the game under test and the events of the last sort. */
export class ShepherdWorld extends World {
  options: Options = {};
  random: Rng = Math.random;
  pens: Critter[] = [];
  state: GameState | null = null;
  events: readonly GameEvent[] = [];

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that starts a game or sets the critter");
    return this.state;
  }
}

setWorldConstructor(ShepherdWorld);
