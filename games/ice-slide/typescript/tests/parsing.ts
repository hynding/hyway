import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { Cell, Direction, GameEvent, GameStatus, Options } from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  width: (value) => ({ width: Number(value) }),
  height: (value) => ({ height: Number(value) }),
  rocks: (value) => ({ rocks: Number(value) }),
  gems: (value) => ({ gems: Number(value) }),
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

const CELL_WORDS: Partial<Record<string, Cell>> = {
  ".": "ice",
  "#": "rock",
  "*": "gem",
  "@": "piece",
};

/** Reads a cell as a scenario writes it. */
export function parseCell(text: string): Cell {
  const word = CELL_WORDS[text];
  if (word === undefined) throw new Error(`unknown cell "${text}"`);
  return word;
}

/** Reads the step's table, row by row, as a scenario writes each cell. */
export function parseCellTable(table: DataTable): Cell[][] {
  return table.raw().map((row) => row.map(parseCell));
}

const STATUS_NAMES: Record<GameStatus, string> = { playing: "playing", won: "won" };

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

const DIRECTION_NAMES: Record<Direction, string> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
};

/** Writes a direction as a scenario writes it. */
export function directionName(direction: Direction): string {
  return DIRECTION_NAMES[direction];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  slide: "slide",
  collect: "collect",
  win: "win",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}
