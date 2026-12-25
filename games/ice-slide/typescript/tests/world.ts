import { setWorldConstructor, World } from "@cucumber/cucumber";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { GameEvent, GameState, Options } from "../src/index.ts";

/** Scenario state for the ice slide steps: the game under test and what the last slide did. */
export class IceSlideWorld extends World {
  options: Options = DEFAULT_OPTIONS;
  state: GameState | null = null;
  hasMoved = false;
  events: GameEvent[] = [];
  comparedStates: GameState[] = [];

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that creates the board or a new game");
    return this.state;
  }
}

setWorldConstructor(IceSlideWorld);
