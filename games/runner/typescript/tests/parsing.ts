import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import type { Action, GameEvent, ObstacleKind, Options } from "../src/index.ts";

const OPTION_NAMES: Partial<Record<string, keyof Options>> = {
  "base speed": "baseSpeed",
  "max speed": "maxSpeed",
  "speed step": "speedStep",
  "level distance": "levelDistance",
  "base spawn gap": "baseSpawnGap",
  "min spawn gap": "minSpawnGap",
  "spawn gap step": "spawnGapStep",
  "max wave size": "maxWaveSize",
  "levels per wave size": "levelsPerWaveSize",
  "action buffer ticks": "actionBufferTicks",
};

/** Reads a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const key = OPTION_NAMES[name];
    if (key === undefined) throw new Error(`unknown runner option "${name}"`);
    return { ...options, [key]: Number(value) };
  }, {});
}

const ACTIONS: readonly Action[] = ["jump", "slide", "shoot", "kick"];

/** Reads actions written as "jump,shoot". */
export function parseActions(text: string): Action[] {
  return text.split(",").map((name) => {
    if (!ACTIONS.includes(name as Action)) throw new Error(`unknown action "${name}"`);
    return name as Action;
  });
}

const OBSTACLE_KINDS: readonly ObstacleKind[] = ["hurdle", "beam", "drone", "brute"];

export function parseObstacleKind(name: string): ObstacleKind {
  if (!OBSTACLE_KINDS.includes(name as ObstacleKind)) throw new Error(`unknown obstacle "${name}"`);
  return name as ObstacleKind;
}

/** Canonical event name used in scenarios; TypeScript event types already use it. */
export function eventName(event: GameEvent): string {
  return event.type;
}
