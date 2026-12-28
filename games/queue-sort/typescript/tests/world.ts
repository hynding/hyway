import { setWorldConstructor, World } from "@cucumber/cucumber";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { Board, GameEvent, GameState, Options } from "../src/index.ts";

/** Scenario state for the Queue sort steps: what one step leaves for the next. */
export class QueueSortWorld extends World {
  options: Options = DEFAULT_OPTIONS;
  state: GameState | null = null;
  events: GameEvent[] = [];
  earlierBoard: Board | null = null;

  /** The game under test. */
  get game(): GameState {
    return this.known(this.state, "game");
  }

  /** A value an earlier step put in the world; an error when none did. */
  known<Value>(value: Value | null, name: string): Value {
    if (value === null) throw new Error(`no ${name}: add a step that sets it`);
    return value;
  }
}

setWorldConstructor(QueueSortWorld);
