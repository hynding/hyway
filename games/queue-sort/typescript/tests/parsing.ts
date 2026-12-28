import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem, getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { GameEvent, GameStatus, ListMove, Options } from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  "queue size": (value) => ({ queueSize: Number(value) }),
  kinds: (value) => ({ kinds: Number(value) }),
  "empty queues": (value) => ({ emptyQueues: Number(value) }),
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
  playing: "playing",
  solved: "solved",
  stuck: "stuck",
};

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  select: "select",
  deselect: "deselect",
  pour: "pour",
  reject: "reject",
  undo: "undo",
  fill: "fill",
  solve: "solve",
  stuck: "stuck",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

/** Reads the step's table of numbers, row by row; "." is 0. */
export function parseCountTable(table: DataTable): number[][] {
  return table.raw().map((row) => row.map((text) => (text === "." ? 0 : Number(text))));
}

/** Reads rows of numbers: "/" stands between rows, "," between the numbers of one and "." is 0. */
export function parseCountRows(text: string): number[][] {
  if (text === "") return [];
  const read = (cell: string): number => (cell === "." ? 0 : Number(cell));
  return text.split("/").map((row) => row.split(",").map(read));
}

/** Reads the step's table: a list move per row, under the names of its fields. */
export function parseListMoveTable(table: DataTable): ListMove[] {
  const [names = [], ...rows] = table.raw();
  return rows.map((row) => {
    const read = (name: string): string => getRequiredItem(row, names.indexOf(name));
    return {
      from: Number(read("from")),
      to: Number(read("to")),
      count: Number(read("count")),
    };
  });
}
