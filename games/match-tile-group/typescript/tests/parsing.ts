import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type {
  GameEvent,
  GameStatus,
  GridPoint,
  GridSize,
  Options,
  OverReason,
  Side,
} from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  width: (value) => ({ width: Number(value) }),
  height: (value) => ({ height: Number(value) }),
  "match size": (value) => ({ matchSize: Number(value) }),
  "tile kinds": (value) => ({ tileKinds: Number(value) }),
  sides: (value) => ({ sides: value.split(",").map(parseSide) }),
  "move limit": (value) => ({ moveLimit: value === "none" ? null : Number(value) }),
  "box matches": (value) => ({ boxMatches: value === "true" }),
  "exploding boxes": (value) => ({ explodingBoxes: value === "true" }),
  "blast radius": (value) => ({ blastRadius: Number(value) }),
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

const SIDE_WORDS: Partial<Record<string, Side>> = {
  top: "top",
  bottom: "bottom",
  left: "left",
  right: "right",
};

/** Reads a side as a scenario writes it. */
export function parseSide(text: string): Side {
  const word = SIDE_WORDS[text];
  if (word === undefined) throw new Error(`unknown side "${text}"`);
  return word;
}

/** Reads the step's table, row by row, as a scenario writes each side. */
export function parseSideTable(table: DataTable): Side[][] {
  return table.raw().map((row) => row.map(parseSide));
}

const STATUS_NAMES: Record<GameStatus, string> = { playing: "playing", over: "over" };

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const OVER_REASON_NAMES: Record<OverReason, string> = { movesSpent: "moves spent", stuck: "stuck" };

/** Writes an over reason as a scenario writes it. */
export function overReasonName(overReason: OverReason): string {
  return OVER_REASON_NAMES[overReason];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  swap: "swap",
  reject: "reject",
  clear: "clear",
  drop: "drop",
  over: "over",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

/** Reads a grid point written as "x,y". */
export function parseGridPoint(text: string): GridPoint {
  const [x, y] = getRequiredItems(text.split(",").map(Number), 0, 2);
  return { x, y };
}

/** Writes a grid point as "x,y". */
export function gridPointText(gridPoint: GridPoint): string {
  return `${gridPoint.x},${gridPoint.y}`;
}

/** Writes a grid size as "width,height". */
export function gridSizeText(gridSize: GridSize): string {
  return `${gridSize.width},${gridSize.height}`;
}

/** Reads the step's table of numbers, row by row; "." is 0. */
export function parseCountTable(table: DataTable): number[][] {
  return table.raw().map((row) => row.map((text) => (text === "." ? 0 : Number(text))));
}
