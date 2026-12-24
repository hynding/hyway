import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type {
  DeathReason,
  Direction,
  GameEvent,
  GameStatus,
  Options,
  Point,
} from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  width: (value) => ({ width: Number(value) }),
  height: (value) => ({ height: Number(value) }),
  wrap: (value) => ({ wrap: value === "true" }),
  "initial length": (value) => ({ initialLength: Number(value) }),
  "points per food": (value) => ({ pointsPerFood: Number(value) }),
  "input buffer": (value) => ({ inputBuffer: Number(value) }),
  "base interval ms": (value) => ({ baseIntervalMs: Number(value) }),
  "min interval ms": (value) => ({ minIntervalMs: Number(value) }),
  "speedup ms": (value) => ({ speedupMs: Number(value) }),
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
  won: "won",
  lost: "lost",
};

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const DEATH_REASON_NAMES: Record<DeathReason, string> = { wall: "wall", self: "self" };

/** Writes a death reason as a scenario writes it. */
export function deathReasonName(deathReason: DeathReason): string {
  return DEATH_REASON_NAMES[deathReason];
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
  move: "move",
  eat: "eat",
  spawnFood: "spawn food",
  die: "die",
  win: "win",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

/** Reads a grid point written as "x,y". */
export function parseGridPoint(text: string): Point {
  const [x, y] = getRequiredItems(text.split(",").map(Number), 0, 2);
  return { x, y };
}

/** Writes a grid point as "x,y". */
export function gridPointText(gridPoint: Point): string {
  return `${gridPoint.x},${gridPoint.y}`;
}
