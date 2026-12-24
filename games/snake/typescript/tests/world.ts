import { setWorldConstructor, World } from "@cucumber/cucumber";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { GameEvent, GameState, Options } from "../src/index.ts";

/** Scenario state for the snake steps: the game under test and the last tick's events. */
export class SnakeWorld extends World {
  options: Options = DEFAULT_OPTIONS;
  state: GameState | null = null;
  events: GameEvent[] = [];

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that creates a new game");
    return this.state;
  }
}

setWorldConstructor(SnakeWorld);
