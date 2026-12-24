import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import type { Direction } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { DeathReason, GameEvent, Options, Point } from "../src/index.ts";

const OPTION_PARSERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  width: (value) => ({ width: Number(value) }),
  height: (value) => ({ height: Number(value) }),
  wrap: (value) => ({ wrap: value === "true" }),
  "initial length": (value) => ({ initialLength: Number(value) }),
  "points per food": (value) => ({ pointsPerFood: Number(value) }),
  "input buffer": (value) => ({ inputBuffer: Number(value) }),
};

/** Reads a two-column table of canonical option names and values; the rest keep their defaults. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const parse = OPTION_PARSERS[name];
    if (parse === undefined) throw new Error(`unknown snake option "${name}"`);
    return { ...options, ...parse(value) };
  }, DEFAULT_OPTIONS);
}

/** Reads points written as "x,y x,y". */
export function parsePoints(text: string): Point[] {
  return text.split(" ").map((pair) => {
    const [x, y] = getRequiredItems(pair.split(",").map(Number), 0, 2);
    return { x, y };
  });
}

/** Writes points in the same notation as `parsePoints`. */
export function formatPoints(points: readonly Point[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

export function parseDirections(text: string): Direction[] {
  return text.split(",") as Direction[];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  move: "move",
  eat: "eat",
  spawnFood: "spawn food",
  die: "die",
  win: "win",
};

/** Canonical event name used in scenarios, e.g. "spawn food". */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

const DEATH_REASON_NAMES: Record<DeathReason, string> = { wall: "wall", self: "self" };

/** Canonical death reason used in scenarios. */
export function deathReasonName(reason: DeathReason | null): string {
  return reason === null ? "none" : DEATH_REASON_NAMES[reason];
}
