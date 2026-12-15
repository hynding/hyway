import { setWorldConstructor, World } from "@cucumber/cucumber";
import type { IWorldOptions } from "@cucumber/cucumber";
import type { GameEvent, GameState, Options, Rng } from "../src/index.ts";

/** Scenario state for the match tile group steps: the game under test and the events of the last swap. */
export class MatchTileGroupWorld extends World {
  options: Options = {};
  random: Rng = Math.random;
  state: GameState | null = null;
  events: GameEvent[] = [];

  constructor(worldOptions: IWorldOptions) {
    super(worldOptions);
  }

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that creates the board or a new game");
    return this.state;
  }
}

setWorldConstructor(MatchTileGroupWorld);
