import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { Direction, GameEvent, GameStatus, Options } from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  size: (value) => ({ size: Number(value) }),
  target: (value) => ({ target: Number(value) }),
  "four chance": (value) => ({ fourChance: Number(value) }),
  "start tiles": (value) => ({ startTiles: Number(value) }),
  "extra start tiles": (value) => ({ extraStartTiles: Number(value) }),
  "random start tiles": (value) => ({ randomStartTiles: value === "true" }),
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

const STATUS_NAMES: Record<GameStatus, string> = { playing: "playing", won: "won", lost: "lost" };

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const DIRECTION_WORDS: Partial<Record<string, Direction>> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
};

/** Reads a direction as a scenario writes it. */
export function parseDirection(text: string): Direction {
  const word = DIRECTION_WORDS[text];
  if (word === undefined) throw new Error(`unknown direction "${text}"`);
  return word;
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  move: "move",
  merge: "merge",
  spawn: "spawn",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

/** Reads the step's table of numbers, row by row; "." is 0. */
export function parseCountTable(table: DataTable): number[][] {
  return table.raw().map((row) => row.map((text) => (text === "." ? 0 : Number(text))));
}
