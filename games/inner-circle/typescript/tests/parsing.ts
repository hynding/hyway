import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { GameEvent, GameStatus, Options, Vector } from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  "player speed": (value) => ({ playerSpeed: Number(value) }),
  "ball speed": (value) => ({ ballSpeed: Number(value) }),
  "ball speed step": (value) => ({ ballSpeedStep: Number(value) }),
  "starting balls": (value) => ({ startingBalls: Number(value) }),
  "max balls": (value) => ({ maxBalls: Number(value) }),
  "spots per ball": (value) => ({ spotsPerBall: Number(value) }),
};

/** Reads a two-column table of option names and values; the rest keep their defaults. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const read = OPTION_READERS[name];
    if (read === undefined) throw new Error(`unknown option "${name}"`);
    return { ...options, ...read(value) };
  }, DEFAULT_OPTIONS);
}

const STATUS_NAMES: Record<GameStatus, string> = {
  ready: "ready",
  playing: "playing",
  paused: "paused",
  lost: "lost",
};

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  collect: "collect",
  arrive: "arrive",
  lose: "lose",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

/** Reads a vector written as "x,y". */
export function parseVector(text: string): Vector {
  const [x, y] = getRequiredItems(text.split(",").map(Number), 0, 2);
  return { x, y };
}
