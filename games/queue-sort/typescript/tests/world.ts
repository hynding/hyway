import { setWorldConstructor, World } from "@cucumber/cucumber";
import type { GameEvent, GameState, Options, Pour } from "../src/index.ts";

/** Scenario state for the queue sort steps: the game under test and what the last step returned. */
export class QueueSortWorld extends World {
  options: Options = {};
  state: GameState | null = null;
  events: GameEvent[] = [];
  comparedStates: GameState[] = [];
  solution: Pour[] | null = null;

  get game(): GameState {
    if (!this.state) throw new Error("no game: add a step that sets the queues or starts a game");
    return this.state;
  }
}

setWorldConstructor(QueueSortWorld);
