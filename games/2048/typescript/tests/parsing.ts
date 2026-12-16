import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import type { GameEvent, Options } from "../src/index.ts";

const EMPTY_CELL = ".";

/** Reads a board table where "." is an empty cell. */
export function parseBoard(table: DataTable): number[][] {
  return table.raw().map((row) => row.map((cell) => (cell === EMPTY_CELL ? 0 : Number(cell))));
}

/** Writes a board in the same notation, so failures read like the scenario. */
export function formatBoard(grid: number[][]): string {
  return grid
    .map((row) => row.map((value) => (value === 0 ? EMPTY_CELL : String(value))).join(" "))
    .join("\n");
}

const OPTION_PARSERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  size: (value) => ({ size: Number(value) }),
  target: (value) => ({ target: Number(value) }),
  "four chance": (value) => ({ fourChance: Number(value) }),
  "start tiles": (value) => ({ startTiles: Number(value) }),
  "extra start tiles": (value) => ({ extraStartTiles: Number(value) }),
  "random start tiles": (value) => ({ randomStartTiles: value === "true" }),
};

/** Reads a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const parse = OPTION_PARSERS[name];
    if (parse === undefined) throw new Error(`unknown 2048 option "${name}"`);
    return { ...options, ...parse(value) };
  }, {});
}

/** Canonical event name used in scenarios, e.g. "spawn". */
export function eventName(event: GameEvent): string {
  return event.type;
}
