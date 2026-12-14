import { setWorldConstructor, World } from "@cucumber/cucumber";
import type { IWorldOptions } from "@cucumber/cucumber";
import type { GameEvent, GameState, Options } from "../src/index.ts";

/** Scenario state for the runner steps: the game under test and the events of the last step. */
export class RunnerWorld extends World {
  options: Options = {};
  state: GameState | null = null;
  events: GameEvent[] = [];

  constructor(worldOptions: IWorldOptions) {
    super(worldOptions);
  }

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that creates a new game");
    return this.state;
  }
}

setWorldConstructor(RunnerWorld);
