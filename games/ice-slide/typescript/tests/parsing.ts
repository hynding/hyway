import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { Cell, Direction, GameEvent, Options } from "../src/index.ts";

const CELL_SYMBOLS: Record<Cell, string> = { ice: ".", rock: "#", gem: "*", piece: "@" };

const SYMBOL_CELLS: Partial<Record<string, Cell>> = {
  ".": "ice",
  "#": "rock",
  "*": "gem",
  "@": "piece",
};

function parseCell(symbol: string): Cell {
  const cell = SYMBOL_CELLS[symbol];
  if (cell === undefined) throw new Error(`unknown cell "${symbol}"`);
  return cell;
}

/** Reads a board table: "@" piece, "#" rock, "*" gem, "." ice. */
export function parseBoard(table: DataTable): Cell[][] {
  return table.raw().map((row) => row.map(parseCell));
}

/** Writes a board in the same notation, so failures read like the scenario. */
export function formatBoard(grid: readonly (readonly Cell[])[]): string {
  return grid.map((row) => row.map((cell) => CELL_SYMBOLS[cell]).join(" ")).join("\n");
}

const OPTION_NAMES: Record<string, keyof Options> = {
  width: "width",
  height: "height",
  rocks: "rocks",
  gems: "gems",
};

/** Reads a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const key = OPTION_NAMES[name];
    if (key === undefined) throw new Error(`unknown ice slide option "${name}"`);
    return { ...options, [key]: Number(value) };
  }, DEFAULT_OPTIONS);
}

/** Reads a canonical direction such as "up". */
export function parseDirection(name: string): Direction {
  if (name === "up" || name === "down" || name === "left" || name === "right") return name;
  throw new Error(`unknown direction "${name}"`);
}

/** Canonical event name used in scenarios, e.g. "collect". */
export function eventName(event: GameEvent): string {
  return event.type;
}
