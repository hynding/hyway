import { setWorldConstructor, World } from "@cucumber/cucumber";
import type { IWorldOptions } from "@cucumber/cucumber";
import type { GameEvent, GameState, MoveResult, Options } from "../src/index.ts";

/** Scenario state for the 2048 steps: the game under test and the last result. */
export class Game2048World extends World {
  options: Options = {};
  state: GameState | null = null;
  lastResult: MoveResult | null = null;
  comparedStates: GameState[] = [];

  constructor(worldOptions: IWorldOptions) {
    super(worldOptions);
  }

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that creates the board or a new game");
    return this.state;
  }

  get result(): MoveResult {
    if (!this.lastResult) throw new Error("no result: add a step that slides or moves");
    return this.lastResult;
  }

  get events(): GameEvent[] {
    return this.result.events;
  }
}

setWorldConstructor(Game2048World);
