import { setWorldConstructor, World } from "@cucumber/cucumber";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { GameEvent, GameState, Options, Rng } from "../src/index.ts";

/** Scenario state for the Match tile group steps: what one step leaves for the next. */
export class MatchTileGroupWorld extends World {
  options: Options = DEFAULT_OPTIONS;
  state: GameState | null = null;
  events: GameEvent[] = [];
  random: Rng | null = null;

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

setWorldConstructor(MatchTileGroupWorld);
